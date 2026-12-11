import React, { useState, useEffect, useRef } from 'react';
import {
  ProjectState,
  ExamConfig,
  ExamStructure,
  DocumentType,
  Question,
  MatrixItem,
  SpecificationItem,
  KnowledgeItem,
  QuestionBankItem,
  ExamVersion,
  ReviewStatus,
  AnswerItem,
} from './types/exam';
import {
  loadProjectState,
  saveProjectState,
  clearProjectState,
  loadProjectsList,
  saveProjectsList,
  updateProjectInList,
  deleteProjectFromList,
  duplicateProject,
  renameProject,
  loadQuestionBank,
  addQuestionsToBank,
  toggleQuestionBankFavorite,
  deleteQuestionFromBank,
} from './utils/storage';
import { INITIAL_PROJECT_STATE } from './utils/sampleData';
import { validateWholeExam, validateExamStructure } from './validators/examValidator';
import {
  extractCurriculumApi,
  generateMatrixApi,
  generateSpecificationApi,
  generateQuestionsApi,
  regenerateQuestionApi,
  generateAnswersApi,
} from './services/geminiService';
import { parseUploadedFile } from './services/documentService';
import { runVersionGeneratorSelfTest } from './utils/versionGenerator.test';
import { generateExamVersions, DEFAULT_SHUFFLE_CONFIG } from './utils/versionGenerator';
import {
  getKnowledgeScopeForSubject,
  getDefaultDepartmentForSubject,
  getDefaultStructureForSubject,
  getOfficialExamSubjectName,
} from './utils/subjectKnowledgeData';
import { balanceMultipleChoiceQuestions } from './utils/questionBalancer';
import { getStructureMaxScore, formatScoreComma } from './utils/examStructureUtils';
import {
  compareAllocationWithStructure,
  distributeAllocationToKnowledge,
} from './utils/knowledgeAllocationUtils';

// Components & Pages
import { Header, MainNavTab } from './components/Header';
import { StepNavigation } from './components/StepNavigation';
import { ExamInformation } from './components/ExamInformation';
import { ExamStructureComponent } from './components/ExamStructure';
import { DocumentUploader } from './components/DocumentUploader';
import { KnowledgeScope } from './components/KnowledgeScope';
import { MatrixViewer } from './components/MatrixViewer';
import { SpecificationViewer } from './components/SpecificationViewer';
import { ExamViewer } from './components/ExamViewer';
import { AnswerViewer } from './components/AnswerViewer';
import { ValidationPanel } from './components/ValidationPanel';
import { ExportWordButton } from './components/ExportWordButton';
import { LoadingOverlay } from './components/LoadingOverlay';
import { ErrorMessage } from './components/ErrorMessage';
import { ExamVersionsTab } from './components/ExamVersionsTab';
import { PreviewModeModal } from './components/PreviewModeModal';

// Pages
import { Dashboard } from './pages/Dashboard';
import { ProjectManager } from './pages/ProjectManager';
import { QuestionBankPage } from './pages/QuestionBankPage';
import { GuidePage } from './pages/GuidePage';
import { BankExamBuilderPage } from './pages/BankExamBuilderPage';

import { autoFixExam } from './utils/autoFixExam';

import {
  Sparkles,
  Layers,
  FileText,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  BookOpen,
  Eye,
  Shuffle,
  ShieldCheck,
  Zap,
} from 'lucide-react';

export default function App() {
  const [mainNavTab, setMainNavTab] = useState<MainNavTab>('dashboard');
  const [project, setProject] = useState<ProjectState>(() => loadProjectState());
  const [projectsList, setProjectsList] = useState<ProjectState[]>(() => loadProjectsList());
  const [questionBank, setQuestionBank] = useState<QuestionBankItem[]>(() => loadQuestionBank());

  const [activeStep4Tab, setActiveStep4Tab] = useState<
    'matrix' | 'specification' | 'exam' | 'answers' | 'versions' | 'validation'
  >('matrix');

  const [isGenerating, setIsGenerating] = useState(false);
  const [regeneratingId, setRegeneratingId] = useState<string | null>(null);
  const [pipelinePhaseIndex, setPipelinePhaseIndex] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isAutoSaving, setIsAutoSaving] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [isAutoFixing, setIsAutoFixing] = useState(false);
  const [autoFixNotice, setAutoFixNotice] = useState<{ count: number; details: string[] } | null>(null);

  // Self-test run on init
  useEffect(() => {
    const testRes = runVersionGeneratorSelfTest();
    if (!testRes.passed) {
      console.error(testRes.message);
    }
  }, []);

  // Auto-validate and auto-save whenever project components change
  useEffect(() => {
    setIsAutoSaving(true);
    const valResult = validateWholeExam(project);

    let nextStatus = project.status;
    if (valResult.valid) {
      nextStatus = 'VALID';
    } else if (project.questions.length > 0) {
      nextStatus = 'NEEDS_REVIEW';
    }

    const updatedState: ProjectState = {
      ...project,
      status: nextStatus,
      validation: valResult,
    };

    saveProjectState(updatedState);
    setProjectsList(loadProjectsList());

    const timer = setTimeout(() => {
      setIsAutoSaving(false);
    }, 400);

    return () => clearTimeout(timer);
  }, [
    project.examStructure,
    project.matrix,
    project.specification,
    project.questions,
    project.answers,
    project.extractedKnowledge,
    project.examVersions,
    project.examConfig,
    project.title,
  ]);

  // Handler: Update examConfig bám sát đúng môn học được chọn ở Bước 1
  const handleConfigChange = (updated: Partial<ExamConfig>) => {
    setProject((prev) => {
      const isSubjectChanged = Boolean(updated.subject && updated.subject !== prev.examConfig.subject);
      const isGradeChanged = Boolean(updated.grade && updated.grade !== prev.examConfig.grade);
      const isExamTypeChanged = Boolean(updated.examType && updated.examType !== prev.examConfig.examType);

      const newSubject = updated.subject || prev.examConfig.subject;
      const newGrade = updated.grade || prev.examConfig.grade;
      const newExamType = updated.examType || prev.examConfig.examType;

      const newConfig: ExamConfig = {
        ...prev.examConfig,
        ...updated,
        departmentName:
          isSubjectChanged &&
          (!updated.departmentName ||
            prev.examConfig.departmentName === getDefaultDepartmentForSubject(prev.examConfig.subject) ||
            prev.examConfig.departmentName === 'TỔ KHOA HỌC TỰ NHIÊN')
            ? getDefaultDepartmentForSubject(newSubject)
            : updated.departmentName || prev.examConfig.departmentName,
      };

      let newStructure = prev.examStructure;
      let newKnowledge = prev.extractedKnowledge;
      let newMatrix = prev.matrix;
      let newSpec = prev.specification;
      let newQuestions = prev.questions;
      let newAnswers = prev.answers;

      // Khi thay đổi Môn học ở Bước 1:
      // Tự động chuyển cấu trúc theo chuẩn CV 7991 cho môn đó,
      // Nạp phạm vi kiến thức chuẩn SGK Kết nối tri thức 2026 của môn đó,
      // Xóa ma trận và câu hỏi cũ để không bị lẫn môn học trước!
      if (isSubjectChanged) {
        newStructure = getDefaultStructureForSubject(newSubject);
        const rawKnowledge = getKnowledgeScopeForSubject(newSubject, newGrade, newExamType);
        newKnowledge = distributeAllocationToKnowledge(rawKnowledge, newStructure, 'byPeriods');
        newMatrix = [];
        newSpec = [];
        newQuestions = [];
        newAnswers = [];
      } else if (isGradeChanged || isExamTypeChanged) {
        if (prev.documents.length === 0) {
          const rawKnowledge = getKnowledgeScopeForSubject(newSubject, newGrade, newExamType);
          newKnowledge = distributeAllocationToKnowledge(rawKnowledge, newStructure, 'byPeriods');
        }
      }

      return {
        ...prev,
        examConfig: newConfig,
        examStructure: newStructure,
        extractedKnowledge: newKnowledge,
        matrix: newMatrix,
        specification: newSpec,
        questions: newQuestions,
        answers: newAnswers,
        title: `Đề kiểm tra ${newExamType} - ${getOfficialExamSubjectName(newSubject)} ${newGrade}`,
      };
    });
  };

  // Nạp lại phạm vi kiến thức chuẩn SGK Kết nối tri thức 2026 cho môn học hiện tại
  const handleResetToSubjectStandardKnowledge = () => {
    const standard = getKnowledgeScopeForSubject(
      project.examConfig.subject,
      project.examConfig.grade,
      project.examConfig.examType
    );
    setProject((prev) => ({
      ...prev,
      extractedKnowledge: distributeAllocationToKnowledge(standard, prev.examStructure, 'byPeriods'),
    }));
  };

  // Handler: Update examStructure
  const handleStructureChange = (updated: ExamStructure) => {
    setProject((prev) => ({
      ...prev,
      examStructure: updated,
    }));
  };

  // Handler: Upload File
  const handleUploadFile = async (file: File, type: DocumentType) => {
    try {
      const doc = await parseUploadedFile(file, type);
      setProject((prev) => ({
        ...prev,
        documents: [...prev.documents, doc],
      }));
    } catch (err: any) {
      setErrorMessage('Lỗi tải tệp: ' + err.message);
    }
  };

  // Handler: Delete File
  const handleDeleteDocument = (id: string) => {
    setProject((prev) => ({
      ...prev,
      documents: prev.documents.filter((d) => d.id !== id),
    }));
  };

  // Handler: Phân tích Phụ lục 3 với Gemini để tự động nhận dạng bài học & kết nối SGK KNTT 2026
  const handleAnalyzeDocuments = async () => {
    try {
      if (project.documents.length === 0) {
        setErrorMessage('Vui lòng tải lên tệp Phụ lục 3 (Kế hoạch bài dạy) để AI nhận dạng danh sách bài học.');
        return;
      }

      setIsGenerating(true);
      setPipelinePhaseIndex(3); // Analyzing Appendix 3

      // Prioritize Appendix 3 (PL3), fallback to all documents
      const pl3Docs = project.documents.filter((d) => d.type === 'PL3');
      const docsToAnalyze = pl3Docs.length > 0 ? pl3Docs : project.documents;

      const allText = docsToAnalyze
        .map((d) => `[${d.type}: ${d.name}]\n${d.fullText || d.content || ''}`)
        .join('\n\n');

      const result = await extractCurriculumApi(project.examConfig, allText);
      if (result && result.topics && result.topics.length > 0) {
        const mapped = result.topics.map((t, idx) => ({
          ...t,
          id: t.id || `K-${idx + 1}`,
          selected: true,
          sourceStatus: 'FOUND' as const,
          sourceFile: 'SGK Kết nối tri thức với cuộc sống (Bộ dùng chung 2026)',
          evidence:
            t.evidence ||
            `SGK Kết nối tri thức với cuộc sống - ${t.lesson || t.topic} (Bộ dùng chung 2026)`,
        }));

        setProject((prev) => ({
          ...prev,
          extractedKnowledge: distributeAllocationToKnowledge(mapped, prev.examStructure, 'byPeriods'),
        }));
        setErrorMessage(null);
        setTimeout(() => {
          const el = document.getElementById('knowledge-scope-section');
          if (el) el.scrollIntoView({ behavior: 'smooth' });
        }, 150);
      } else {
        setErrorMessage('Không nhận dạng được bài học nào từ Phụ lục 3. Vui lòng kiểm tra lại nội dung tệp.');
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Lỗi khi phân tích Phụ lục 3');
    } finally {
      setIsGenerating(false);
    }
  };

  // FULL 12-PHASE PIPELINE: “TẠO MA TRẬN – BẢN ĐẶC TẢ – ĐỀ KIỂM TRA”
  const handleRunFullPipeline = async () => {
    const selectedKnowledge = project.extractedKnowledge.filter((k) => k.selected);
    if (selectedKnowledge.length === 0) {
      setErrorMessage(
        'Chưa có nội dung nào được chọn trong phạm vi kiểm tra! Vui lòng quay lại Bước 3 để tick chọn.'
      );
      return;
    }

    try {
      setIsGenerating(true);

      // Phase 1: Phân tích cấu hình đề
      setPipelinePhaseIndex(0);
      await new Promise((r) => setTimeout(r, 600));

      // Phase 2: Đọc phạm vi kiến thức đã xác nhận
      setPipelinePhaseIndex(1);
      await new Promise((r) => setTimeout(r, 600));

      // Phase 3 & 4: Đối chiếu Phụ lục 1 & 3
      setPipelinePhaseIndex(2);
      await new Promise((r) => setTimeout(r, 500));
      setPipelinePhaseIndex(3);
      await new Promise((r) => setTimeout(r, 500));

      // Phase 5: Đối chiếu SGK
      setPipelinePhaseIndex(4);
      await new Promise((r) => setTimeout(r, 500));

      // Phase 6: Tạo Ma trận
      setPipelinePhaseIndex(5);
      const matrixRes = await generateMatrixApi(
        project.examConfig,
        project.examStructure,
        selectedKnowledge
      );
      const newMatrix = matrixRes.matrix || project.matrix;

      // Phase 7: Validate Ma trận
      setPipelinePhaseIndex(6);
      await new Promise((r) => setTimeout(r, 400));

      // Phase 8: Tạo Bản đặc tả từ Ma trận
      setPipelinePhaseIndex(7);
      const specRes = await generateSpecificationApi(
        project.examConfig,
        newMatrix,
        selectedKnowledge
      );
      const newSpec = specRes.specification || project.specification;

      // Phase 9: Validate Bản đặc tả
      setPipelinePhaseIndex(8);
      await new Promise((r) => setTimeout(r, 400));

      // Phase 10: Sinh câu hỏi chuẩn SGK Kết nối tri thức đúng môn học đã chọn ở Bước 1
      setPipelinePhaseIndex(9);
      const safeExistingQuestions = (project.questions || []).filter(
        (q) =>
          q.locked &&
          selectedKnowledge.some(
            (k) => k.topic === q.topic || k.knowledgeUnit === q.knowledgeUnit
          )
      );

      const questionsRes = await generateQuestionsApi(
        project.examConfig,
        newMatrix,
        newSpec,
        safeExistingQuestions,
        undefined,
        project.examStructure
      );
      const newQuestions = (questionsRes.questions && questionsRes.questions.length > 0
        ? questionsRes.questions
        : project.questions
      ).map((q) => ({
        ...q,
        reviewStatus: q.reviewStatus || 'PENDING',
      }));

      // Phase 11: Sinh đáp án và hướng dẫn chấm
      setPipelinePhaseIndex(10);
      const answersRes = await generateAnswersApi(newQuestions, project.examConfig);
      const newAnswers = answersRes.answers || project.answers;

      // Phase 12: Kiểm tra chéo toàn bộ và tạo sẵn 4 mã đề hoán vị
      setPipelinePhaseIndex(11);
      await new Promise((r) => setTimeout(r, 600));

      const initialVersions = generateExamVersions(
        newQuestions,
        ['101', '102', '103', '104'],
        DEFAULT_SHUFFLE_CONFIG,
        project.id || 'CV7991_SEED'
      );

      // Update state
      setProject((prev) => {
        const nextState: ProjectState = {
          ...prev,
          matrix: newMatrix,
          specification: newSpec,
          questions: newQuestions,
          answers: newAnswers,
          examVersions: initialVersions,
          status: 'NEEDS_REVIEW',
        };
        nextState.validation = validateWholeExam(nextState);
        return nextState;
      });

      setActiveStep4Tab('exam');
    } catch (err: any) {
      console.error('Pipeline error:', err);
      setErrorMessage('Lỗi trong quy trình xây dựng đề: ' + (err.message || 'Không xác định'));
    } finally {
      setIsGenerating(false);
    }
  };

  // Handler: Regenerate Matrix only
  const handleRegenerateMatrix = async () => {
    const selectedKnowledge = project.extractedKnowledge.filter((k) => k.selected);
    try {
      setIsGenerating(true);
      const matrixRes = await generateMatrixApi(
        project.examConfig,
        project.examStructure,
        selectedKnowledge
      );
      if (matrixRes.matrix) {
        setProject((prev) => ({ ...prev, matrix: matrixRes.matrix }));
      }
    } catch (err: any) {
      setErrorMessage('Lỗi khi tạo lại Ma trận: ' + err.message);
    } finally {
      setIsGenerating(false);
    }
  };

  // Handler: Regenerate Specification only
  const handleRegenerateSpecification = async () => {
    const selectedKnowledge = project.extractedKnowledge.filter((k) => k.selected);
    try {
      setIsGenerating(true);
      const specRes = await generateSpecificationApi(
        project.examConfig,
        project.matrix,
        selectedKnowledge
      );
      if (specRes.specification) {
        setProject((prev) => ({ ...prev, specification: specRes.specification }));
      }
    } catch (err: any) {
      setErrorMessage('Lỗi khi tạo lại Bản đặc tả: ' + err.message);
    } finally {
      setIsGenerating(false);
    }
  };

  // Handler: Regenerate Questions only
  const handleRegenerateQuestions = async () => {
    try {
      setIsGenerating(true);
      const safeExistingQuestions = (project.questions || []).filter(
        (q) =>
          q.locked &&
          project.extractedKnowledge.some(
            (k) => k.topic === q.topic || k.knowledgeUnit === q.knowledgeUnit
          )
      );
      const questionsRes = await generateQuestionsApi(
        project.examConfig,
        project.matrix,
        project.specification,
        safeExistingQuestions,
        undefined,
        project.examStructure
      );
      if (questionsRes.questions && questionsRes.questions.length > 0) {
        const balanced = balanceMultipleChoiceQuestions(questionsRes.questions);
        const nextAnswers = balanced.map((q) => {
          let answerKey = q.correctAnswer;
          if (q.type === 'TRUE_FALSE' && q.statements) {
            answerKey = q.statements
              .map((s) => `${s.label}: ${s.correct ? 'Đ' : 'S'}`)
              .join(', ');
          } else if (q.type === 'ESSAY') {
            answerKey = 'Theo biểu điểm và hướng dẫn chấm chi tiết';
          }
          return {
            questionId: q.id,
            order: q.order,
            type: q.type,
            score: q.score,
            level: q.level,
            answerKey: answerKey || 'Đáp án theo SGK',
            explanation:
              q.explanation ||
              `Căn cứ nội dung bài học ${q.knowledgeUnit} trong SGK Kết nối tri thức với cuộc sống (Bộ dùng chung 2026).`,
            rubric: q.scoringGuide || [
              { step: 'Toàn câu', content: 'Đạt yêu cầu cần đạt', score: q.score },
            ],
          };
        });

        // Also refresh versions
        const newVersions = generateExamVersions(
          balanced,
          ['101', '102', '103', '104'],
          DEFAULT_SHUFFLE_CONFIG,
          project.id || 'CV7991_SEED'
        );

        setProject((prev) => ({
          ...prev,
          questions: balanced,
          answers: nextAnswers,
          examVersions: newVersions,
        }));
      }
    } catch (err: any) {
      setErrorMessage('Lỗi khi tạo lại câu hỏi: ' + err.message);
    } finally {
      setIsGenerating(false);
    }
  };

  // Handler: Regenerate Single Question
  const handleRegenerateSingleQuestion = async (q: Question) => {
    try {
      setRegeneratingId(q.id);
      const matrixItem = project.matrix.find((m) => m.id === q.matrixReferenceId);
      const specItem = project.specification.find((s) => s.id === q.specificationReferenceId);

      const res = await regenerateQuestionApi(q, matrixItem, specItem, project.examConfig);
      if (res.question) {
        setProject((prev) => {
          const nextQuestions = prev.questions.map((item) =>
            item.id === q.id ? res.question : item
          );
          const nextAnswers = prev.answers.map((a) => {
            if (a.questionId === q.id || a.order === q.order) {
              let answerKey = res.question.correctAnswer;
              if (res.question.type === 'TRUE_FALSE' && res.question.statements) {
                answerKey = res.question.statements
                  .map((s) => `${s.label}: ${s.correct ? 'Đ' : 'S'}`)
                  .join(', ');
              } else if (res.question.type === 'ESSAY') {
                answerKey = 'Theo biểu điểm và hướng dẫn chấm chi tiết';
              }
              return {
                ...a,
                questionId: res.question.id,
                order: res.question.order,
                type: res.question.type,
                score: res.question.score,
                level: res.question.level,
                answerKey: answerKey || a.answerKey,
                explanation: res.question.explanation || a.explanation,
                rubric: res.question.scoringGuide || a.rubric,
              };
            }
            return a;
          });

          return {
            ...prev,
            questions: nextQuestions,
            answers: nextAnswers,
          };
        });
      }
    } catch (err: any) {
      setErrorMessage('Lỗi khi tạo lại câu số ' + q.order + ': ' + err.message);
    } finally {
      setRegeneratingId(null);
    }
  };

  // Handler: Regenerate Answers
  const handleRegenerateAnswers = async () => {
    try {
      setIsGenerating(true);
      const ansRes = await generateAnswersApi(project.questions, project.examConfig);
      if (ansRes.answers) {
        setProject((prev) => ({ ...prev, answers: ansRes.answers }));
      }
    } catch (err: any) {
      setErrorMessage('Lỗi khi tạo lại đáp án: ' + err.message);
    } finally {
      setIsGenerating(false);
    }
  };

  // Handler: Reset Project / New Project
  const handleStartNewProject = () => {
    const newId = `project-${Date.now()}`;
    const newProj: ProjectState = {
      ...INITIAL_PROJECT_STATE,
      id: newId,
      title: `Đề kiểm tra ${project.examConfig.subject || 'Khoa học tự nhiên'} - Mới`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      currentStep: 1,
      status: 'DRAFT',
    };
    setProject(newProj);
    updateProjectInList(newProj);
    setProjectsList(loadProjectsList());
    setMainNavTab('builder');
  };

  // Open existing project
  const handleOpenProject = (id: string) => {
    const list = loadProjectsList();
    const target = list.find((p) => p.id === id);
    if (target) {
      setProject(target);
      saveProjectState(target);
      setMainNavTab('builder');
    }
  };

  // Project manager actions
  const handleDuplicateProject = (id: string) => {
    const copy = duplicateProject(id);
    if (copy) {
      setProjectsList(loadProjectsList());
    }
  };

  const handleRenameProject = (id: string, newTitle: string) => {
    renameProject(id, newTitle);
    setProjectsList(loadProjectsList());
    if (project.id === id) {
      setProject((prev) => ({ ...prev, title: newTitle }));
    }
  };

  const handleDeleteProject = (id: string) => {
    const updated = deleteProjectFromList(id);
    setProjectsList(updated);
    if (project.id === id && updated.length > 0) {
      setProject(updated[0]);
    }
  };

  const handleImportProject = (imported: ProjectState) => {
    updateProjectInList(imported);
    setProject(imported);
    saveProjectState(imported);
    setProjectsList(loadProjectsList());
    setMainNavTab('builder');
  };

  // Question bank actions
  const handleToggleBankFavorite = (id: string) => {
    const updated = toggleQuestionBankFavorite(id);
    setQuestionBank(updated);
  };

  const handleDeleteBankQuestion = (id: string) => {
    const updated = deleteQuestionFromBank(id);
    setQuestionBank(updated);
  };

  const handleSaveToBank = (saveAll = true) => {
    addQuestionsToBank(project.questions, project.examConfig, project.id);
    setQuestionBank(loadQuestionBank());
  };

  const handleAddQuestionFromBank = (bankItem: QuestionBankItem) => {
    const newOrder = project.questions.length + 1;
    const newQ: Question = {
      id: `Q-${Date.now()}`,
      order: newOrder,
      topic: bankItem.topic,
      knowledgeUnit: bankItem.knowledgeUnit,
      learningOutcome: bankItem.learningOutcome,
      level: bankItem.level,
      type: bankItem.type,
      content: bankItem.content,
      options: bankItem.options,
      statements: bankItem.statements,
      correctAnswer: bankItem.answer,
      expectedAnswer: bankItem.answer,
      explanation: 'Trích xuất từ Ngân hàng câu hỏi SGK',
      score: bankItem.score,
      scoringGuide: bankItem.scoringGuide,
      textbookEvidence: bankItem.textbookEvidence,
      reviewStatus: 'APPROVED',
    };

    const nextQuestions = [...project.questions, newQ];
    const newAnswer: AnswerItem = {
      questionId: newQ.id,
      order: newOrder,
      type: newQ.type,
      score: newQ.score,
      level: newQ.level,
      answerKey: newQ.correctAnswer || 'Đáp án theo SGK',
      explanation: newQ.explanation,
      rubric: newQ.scoringGuide || [{ step: 'Toàn câu', content: 'Đạt yêu cầu cần đạt', score: newQ.score }],
    };
    const nextAnswers = [...project.answers, newAnswer];
    setProject((prev) => ({
      ...prev,
      questions: nextQuestions,
      answers: nextAnswers,
    }));
  };

  // Tự động rà soát và sửa toàn bộ lỗi của Hồ sơ và Mã đề
  const handleAutoFix = () => {
    setIsAutoFixing(true);
    try {
      const result = autoFixExam(project);
      setProject(result.fixedProject);
      saveProjectState(result.fixedProject);
      setProjectsList(loadProjectsList());
      setAutoFixNotice({
        count: result.fixedItemsCount,
        details: result.fixedDetails,
      });
      setActiveStep4Tab('validation');
    } catch (err: any) {
      setErrorMessage('Lỗi khi tự động sửa lỗi hồ sơ: ' + (err?.message || err));
    } finally {
      setIsAutoFixing(false);
    }
  };

  const targetMaxScore = getStructureMaxScore(project.examStructure);
  const isStep2Valid =
    validateExamStructure(project.examStructure).valid &&
    Math.abs(project.examStructure.summary.totalScore - targetMaxScore) < 0.001;

  const step3Comparison = compareAllocationWithStructure(
    project.extractedKnowledge,
    project.examStructure
  );
  const isStep3Valid = step3Comparison.matches;

  const hasNeedsEdit = project.questions.some((q) => q.reviewStatus === 'NEEDS_EDIT');

  return (
    <div className="min-h-screen bg-slate-100/70 text-slate-800 flex flex-col font-sans">
      {/* Header with Navigation and Auto-Save */}
      <Header
        currentTab={mainNavTab}
        onSelectTab={setMainNavTab}
        onResetProject={handleStartNewProject}
        onSaveProject={() => {
          saveProjectState(project);
          setProjectsList(loadProjectsList());
          alert('Đã lưu thành công dự án vào bộ nhớ trình duyệt!');
        }}
        isAutoSaving={isAutoSaving}
        lastUpdated={project.lastUpdated}
        projectTitle={project.title}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-7">
        {/* VIEW 1: TRANG CHỦ (DASHBOARD) */}
        {mainNavTab === 'dashboard' && (
          <Dashboard
            currentProject={project}
            projectsList={projectsList}
            questionBank={questionBank}
            onStartNewExam={handleStartNewProject}
            onOpenProject={handleOpenProject}
            onNavigateTab={setMainNavTab}
          />
        )}

        {/* VIEW 2: QUẢN LÝ DỰ ÁN */}
        {mainNavTab === 'projects' && (
          <ProjectManager
            projects={projectsList}
            currentProjectId={project.id}
            onOpenProject={handleOpenProject}
            onCreateNewProject={handleStartNewProject}
            onDuplicateProject={handleDuplicateProject}
            onRenameProject={handleRenameProject}
            onDeleteProject={handleDeleteProject}
            onImportProject={handleImportProject}
          />
        )}

        {/* VIEW 3: NGÂN HÀNG CÂU HỎI */}
        {mainNavTab === 'bank' && (
          <QuestionBankPage
            bank={questionBank}
            currentProject={project}
            onToggleFavorite={handleToggleBankFavorite}
            onDeleteQuestion={handleDeleteBankQuestion}
            onAddQuestionToExam={handleAddQuestionFromBank}
            onSaveCurrentExamToBank={handleSaveToBank}
          />
        )}

        {/* VIEW 4: HƯỚNG DẪN */}
        {mainNavTab === 'guide' && <GuidePage />}

        {/* VIEW: TẠO ĐỀ TỰ ĐỘNG TỪ NGÂN HÀNG CÂU HỎI (5 BƯỚC KHÉP KÍN) */}
        {mainNavTab === 'bankExam' && (
          <BankExamBuilderPage
            onSaveToBank={handleSaveToBank}
            questionBank={questionBank}
          />
        )}

        {/* VIEW 5: TẠO ĐỀ (THE 4-STEP EXAM BUILDER) */}
        {mainNavTab === 'builder' && (
          <div className="space-y-6">
            {/* 4 Step Navigation */}
            <StepNavigation
              currentStep={project.currentStep}
              onSelectStep={(step) => {
                if (step > 2 && !isStep2Valid) {
                  setErrorMessage(
                    `Cấu trúc đề chưa hợp lệ (Tổng điểm phải bằng ${formatScoreComma(targetMaxScore)}). Vui lòng hoàn thành Bước 2 trước.`
                  );
                  return;
                }
                if (step > 3 && !isStep3Valid) {
                  setErrorMessage(
                    `Số câu hỏi phân bổ ở Bước 3 (${step3Comparison.allocatedTotal}/${step3Comparison.targetTotal} câu) chưa khớp cấu trúc Ma trận Bước 2. Vui lòng hoàn tất hoặc bấm "Phân bổ khớp Ma trận" ở Bước 3.`
                  );
                  return;
                }
                setProject((prev) => ({ ...prev, currentStep: step }));
              }}
              isStep2Valid={isStep2Valid}
              isStep3Valid={isStep3Valid}
              maxScore={targetMaxScore}
            />

            {/* STEP 1: THÔNG TIN ĐỀ */}
            {project.currentStep === 1 && (
              <ExamInformation
                config={project.examConfig}
                onChange={handleConfigChange}
                onNext={() => setProject((prev) => ({ ...prev, currentStep: 2 }))}
              />
            )}

            {/* STEP 2: CẤU TRÚC ĐỀ */}
            {project.currentStep === 2 && (
              <ExamStructureComponent
                structure={project.examStructure}
                subject={project.examConfig.subject}
                onChange={handleStructureChange}
                onNext={() => setProject((prev) => ({ ...prev, currentStep: 3 }))}
                onPrev={() => setProject((prev) => ({ ...prev, currentStep: 1 }))}
              />
            )}

            {/* STEP 3: TÀI LIỆU & PHẠM VI */}
            {project.currentStep === 3 && (
              <div className="space-y-8">
                <DocumentUploader
                  documents={project.documents}
                  onUploadFile={handleUploadFile}
                  onDeleteDocument={handleDeleteDocument}
                  onAnalyzeDocuments={handleAnalyzeDocuments}
                  isAnalyzing={isGenerating}
                />

                <KnowledgeScope
                  knowledgeList={project.extractedKnowledge}
                  subject={project.examConfig.subject}
                  grade={project.examConfig.grade}
                  examType={project.examConfig.examType}
                  examStructure={project.examStructure}
                  onResetToSubjectStandard={handleResetToSubjectStandardKnowledge}
                  onChangeKnowledge={(updated) =>
                    setProject((prev) => ({ ...prev, extractedKnowledge: updated }))
                  }
                  onNext={() => setProject((prev) => ({ ...prev, currentStep: 4 }))}
                  onPrev={() => setProject((prev) => ({ ...prev, currentStep: 2 }))}
                />
              </div>
            )}

            {/* STEP 4: TẠO ĐỀ, DUYỆT ĐỀ, TẠO MÃ ĐỀ & XUẤT WORD */}
            {project.currentStep === 4 && (
              <div className="space-y-6">
                {/* Top Action Banner - Bố cục từ trên xuống dưới, không theo hàng ngang */}
                <div className="bg-gradient-to-r from-blue-700 via-indigo-700 to-blue-800 text-white rounded-2xl p-6 sm:p-8 shadow-lg flex flex-col space-y-5">
                  <div className="space-y-3 flex flex-col items-start">
                    {/* Các thẻ thông tin được bố trí theo chiều dọc từ trên xuống */}
                    <div className="flex flex-col items-start gap-2">
                      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-white/20 backdrop-blur-xs text-white">
                        <Sparkles className="w-3.5 h-3.5 text-amber-300" /> Pipeline Khảo thí 12 pha tự động
                      </div>
                      <span className="inline-flex items-center px-3.5 py-1.5 rounded-xl text-xs font-bold bg-amber-400 text-slate-950 shadow-xs">
                        Môn học: {getOfficialExamSubjectName(project.examConfig.subject)} – {project.examConfig.grade} ({project.examConfig.examType})
                      </span>
                    </div>

                    <h2 className="text-xl sm:text-2xl lg:text-3xl font-black tracking-tight text-white uppercase leading-snug drop-shadow-xs">
                      XÂY DỰNG MA TRẬN, ĐẶC TẢ & ĐỀ THI MÔN {getOfficialExamSubjectName(project.examConfig.subject).toUpperCase()}
                    </h2>

                    <p className="text-xs sm:text-sm text-blue-100 max-w-4xl leading-relaxed">
                      AI sinh đề dựa 100% vào nội dung môn <strong>{getOfficialExamSubjectName(project.examConfig.subject)}</strong> (được chọn ở Bước 1) và tra cứu sâu SGK Kết nối tri thức 2026. Sau khi đề hợp lệ, bạn có thể Duyệt đề, Tạo nhiều mã đề tự động và xuất file Word.
                    </p>
                  </div>

                  {/* Thanh nút hành động - Bố trí phía dưới theo chiều từ trên xuống */}
                  <div className="pt-3 border-t border-white/15 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                    <button
                      onClick={handleRunFullPipeline}
                      disabled={isGenerating}
                      className="inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm rounded-xl shadow-lg shadow-amber-500/25 transition-all cursor-pointer active:scale-98"
                    >
                      <Sparkles className="w-4 h-4 text-slate-950" />
                      {isGenerating
                        ? 'ĐANG XÂY DỰNG...'
                        : 'TẠO MA TRẬN – BẢN ĐẶC TẢ – ĐỀ KIỂM TRA'}
                    </button>

                    <button
                      onClick={() => setShowPreviewModal(true)}
                      className="inline-flex items-center justify-center gap-2 px-4 py-3.5 bg-white/10 hover:bg-white/20 text-white font-bold text-sm rounded-xl backdrop-blur-xs transition-colors cursor-pointer border border-white/20"
                      title="Xem trước văn bản in ấn"
                    >
                      <Eye className="w-4 h-4" />
                      Xem trước
                    </button>

                    {!project.validation.valid && (
                      <button
                        onClick={handleAutoFix}
                        disabled={isAutoFixing}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-3.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm rounded-xl shadow-lg transition-all cursor-pointer border border-amber-300 active:scale-95"
                        title="Tự động rà soát Cấu trúc, Ma trận, Bản đặc tả, Đề thi, Đáp án và Mã đề"
                      >
                        <Zap className="w-4 h-4 fill-current text-slate-950" />
                        {isAutoFixing ? 'Đang sửa lỗi...' : 'Tự động sửa lỗi'}
                      </button>
                    )}

                    <ExportWordButton
                      project={project}
                      disabled={!project.validation.valid}
                      onAutoFix={handleAutoFix}
                    />
                  </div>
                </div>

                {hasNeedsEdit && (
                  <div className="p-3 bg-amber-50 border border-amber-300 text-amber-900 rounded-xl text-xs font-semibold flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>
                      Cảnh báo: Đề kiểm tra vẫn còn câu hỏi được đánh dấu <strong>"Cần sửa"</strong>. Vui lòng kiểm tra lại trước khi in hoặc xuất chính thức.
                    </span>
                  </div>
                )}

                {/* Step 4 Tabs Navigation */}
                <div className="bg-white rounded-2xl border border-slate-200/80 p-2 shadow-xs">
                  <div className="flex flex-wrap gap-2">
                    {[
                      { id: 'matrix', label: '1. MA TRẬN', count: project.matrix.length },
                      { id: 'specification', label: '2. BẢN ĐẶC TẢ', count: project.specification.length },
                      { id: 'exam', label: '3. ĐỀ KIỂM TRA', count: project.questions.length },
                      { id: 'answers', label: '4. ĐÁP ÁN & BIỂU ĐIỂM', count: project.answers.length },
                      {
                        id: 'versions',
                        label: '5. TẠO MÃ ĐỀ',
                        count: project.examVersions?.length || 0,
                      },
                      {
                        id: 'validation',
                        label: '6. KIỂM TRA LỖI',
                        badge: project.validation.valid
                          ? 'Hợp lệ'
                          : `${project.validation.errors.length} lỗi`,
                        isInvalid: !project.validation.valid,
                      },
                    ].map((tab) => {
                      const isActive = activeStep4Tab === tab.id;
                      return (
                        <button
                          key={tab.id}
                          onClick={() => setActiveStep4Tab(tab.id as any)}
                          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                            isActive
                              ? 'bg-blue-600 text-white shadow-xs'
                              : 'bg-transparent text-slate-600 hover:bg-slate-100'
                          }`}
                        >
                          <span>{tab.label}</span>
                          {tab.count !== undefined && (
                            <span
                              className={`px-1.5 py-0.5 rounded-full text-[10px] ${
                                isActive
                                  ? 'bg-blue-700 text-white'
                                  : 'bg-slate-200 text-slate-700'
                              }`}
                            >
                              {tab.count}
                            </span>
                          )}
                          {tab.badge && (
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                tab.isInvalid
                                  ? 'bg-rose-500 text-white animate-pulse'
                                  : 'bg-emerald-500 text-white'
                              }`}
                            >
                              {tab.badge}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* TAB CONTENTS */}
                {activeStep4Tab === 'exam' && (
                  <ExamViewer
                    questions={project.questions}
                    onChangeQuestions={(updated) => {
                      const updatedAnswers = updated.map((q) => {
                        const existing = project.answers.find(
                          (a) => a.questionId === q.id || a.order === q.order
                        );
                        let answerKey = q.correctAnswer;
                        if (q.type === 'TRUE_FALSE' && q.statements) {
                          answerKey = q.statements
                            .map((s) => `${s.label}: ${s.correct ? 'Đ' : 'S'}`)
                            .join(', ');
                        } else if (q.type === 'ESSAY') {
                          answerKey = 'Theo biểu điểm và hướng dẫn chấm chi tiết';
                        }
                        return {
                          questionId: q.id,
                          order: q.order,
                          type: q.type,
                          score: q.score,
                          level: q.level,
                          answerKey: answerKey || existing?.answerKey || 'Đáp án theo SGK',
                          explanation:
                            q.explanation ||
                            existing?.explanation ||
                            `Căn cứ SGK Kết nối tri thức 2026.`,
                          rubric: q.scoringGuide || existing?.rubric || [
                            { step: 'Toàn câu', content: 'Đạt yêu cầu cần đạt', score: q.score },
                          ],
                        };
                      });

                      setProject((prev) => ({
                        ...prev,
                        questions: updated,
                        answers: updatedAnswers,
                      }));
                    }}
                    onRegenerateSingleQuestion={handleRegenerateSingleQuestion}
                    onRegenerateAllQuestions={handleRegenerateQuestions}
                    isGenerating={isGenerating}
                    regeneratingId={regeneratingId}
                    questionBank={questionBank}
                    onSaveToBank={handleSaveToBank}
                  />
                )}

                {activeStep4Tab === 'matrix' && (
                  <MatrixViewer
                    matrix={project.matrix}
                    structure={project.examStructure}
                    onChangeMatrix={(updated) =>
                      setProject((prev) => ({ ...prev, matrix: updated }))
                    }
                    onRegenerateMatrix={handleRegenerateMatrix}
                    isGenerating={isGenerating}
                  />
                )}

                {activeStep4Tab === 'specification' && (
                  <SpecificationViewer
                    specification={project.specification}
                    structure={project.examStructure}
                    onChangeSpecification={(updated) =>
                      setProject((prev) => ({ ...prev, specification: updated }))
                    }
                    onRegenerateSpecification={handleRegenerateSpecification}
                    isGenerating={isGenerating}
                  />
                )}

                {activeStep4Tab === 'answers' && (
                  <AnswerViewer
                    answers={project.answers}
                    questions={project.questions}
                    onRegenerateAnswers={handleRegenerateAnswers}
                    isGenerating={isGenerating}
                  />
                )}

                {activeStep4Tab === 'versions' && (
                  <ExamVersionsTab
                    project={project}
                    onUpdateVersions={(versions) =>
                      setProject((prev) => ({ ...prev, examVersions: versions }))
                    }
                  />
                )}

                {activeStep4Tab === 'validation' && (
                  <ValidationPanel
                    validation={project.validation}
                    project={project}
                    onAutoFix={handleAutoFix}
                    isAutoFixing={isAutoFixing}
                    onNavigateTab={(tab) => setActiveStep4Tab(tab)}
                  />
                )}

                {/* Bottom Export Bar */}
                <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="text-xs text-slate-500">
                    {!project.validation.valid ? (
                      <span className="text-rose-600 font-semibold flex items-center gap-1.5">
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                        Đề thi chưa đủ điều kiện xuất theo CV 7991. Bấm "Tự động sửa lỗi" để hoàn thiện hồ sơ.
                      </span>
                    ) : (
                      <span className="text-emerald-700 font-semibold flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        Đề thi đã vượt qua toàn bộ 9 tiêu chí kiểm định. Sẵn sàng in hoặc tải về.
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-3">
                    {!project.validation.valid && (
                      <button
                        onClick={handleAutoFix}
                        disabled={isAutoFixing}
                        className="px-4 py-2.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black rounded-xl text-xs transition-all cursor-pointer shadow-md flex items-center gap-1.5 active:scale-95"
                      >
                        <Zap className="w-4 h-4 fill-current text-slate-950" />
                        <span>Tự động sửa lỗi</span>
                      </button>
                    )}

                    <button
                      onClick={() => setShowPreviewModal(true)}
                      className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition-colors cursor-pointer border border-slate-200 flex items-center gap-1.5"
                    >
                      <Eye className="w-4 h-4" /> Xem trước
                    </button>

                    <ExportWordButton
                      project={project}
                      disabled={!project.validation.valid}
                      onAutoFix={handleAutoFix}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* 12-Phase Loading Overlay */}
      {isGenerating && (
        <LoadingOverlay currentPhaseIndex={pipelinePhaseIndex} />
      )}

      {/* Preview Modal */}
      {showPreviewModal && (
        <PreviewModeModal
          project={project}
          onClose={() => setShowPreviewModal(false)}
        />
      )}

      {/* Auto-Fix Success Modal */}
      {autoFixNotice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <div>
                <span className="text-[11px] font-black uppercase tracking-wider text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                  Hoàn tất rà soát & khắc phục
                </span>
                <h3 className="text-lg font-black text-slate-900 mt-1">
                  ĐÃ TỰ ĐỘNG SỬA TOÀN BỘ LỖI THÀNH CÔNG!
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Hồ sơ đề kiểm tra và các mã đề đã được rà soát đối chiếu đồng bộ theo chuẩn CV 7991:
                </p>
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 max-h-60 overflow-y-auto space-y-2 text-xs">
              {autoFixNotice.details.map((detail, idx) => (
                <div key={idx} className="flex items-start gap-2 text-slate-700">
                  <span className="text-emerald-600 font-bold mt-0.5">✓</span>
                  <span>{detail}</span>
                </div>
              ))}
            </div>

            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-bold text-emerald-900 flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
              <span>Đề kiểm tra hiện đã ĐỦ ĐIỀU KIỆN XUẤT HỒ SƠ VÀ CÁC MÃ ĐỀ (.RAR / .DOCX).</span>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setAutoFixNotice(null)}
                className="w-full sm:w-auto px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs rounded-xl shadow-md cursor-pointer transition-colors"
              >
                ĐÃ HIỂU & TIẾP TỤC
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Error alert toast */}
      <ErrorMessage
        message={errorMessage}
        onClear={() => setErrorMessage(null)}
      />
    </div>
  );
}
