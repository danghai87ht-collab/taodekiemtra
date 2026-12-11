import {
  ProjectState,
  QuestionBankItem,
  Question,
  ExamConfig,
  ProjectBackup,
} from '../types/exam';
import { INITIAL_PROJECT_STATE, SAMPLE_QUESTIONS, DEFAULT_EXAM_CONFIG } from './sampleData';
import { getStructureMaxScore } from './examStructureUtils';
import {
  deriveAllocationFromMatrix,
  ensureKnowledgeAllocationInitialized,
  sumAllocationTotals,
  sumKnowledgeAllocations,
} from './knowledgeAllocationUtils';

const CURRENT_PROJECT_KEY = 'cv7991_current_project_v3';
const ALL_PROJECTS_KEY = 'cv7991_projects_list_v3';
const QUESTION_BANK_KEY = 'cv7991_question_bank_v3';
const DOC_CACHE_KEY = 'cv7991_document_cache_v3';

/**
 * Format ISO date string into Vietnamese locale string (DD/MM/YYYY HH:mm)
 */
export function formatVNDate(isoStr?: string): string {
  if (!isoStr) return '--';
  try {
    const d = new Date(isoStr);
    if (isNaN(d.getTime())) return isoStr;
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    const hours = String(d.getHours()).padStart(2, '0');
    const minutes = String(d.getMinutes()).padStart(2, '0');
    return `${day}/${month}/${year} ${hours}:${minutes}`;
  } catch {
    return isoStr;
  }
}

// -------------------------------------------------------------
// CURRENT ACTIVE PROJECT
// -------------------------------------------------------------

export function loadProjectState(): ProjectState {
  try {
    const raw = localStorage.getItem(CURRENT_PROJECT_KEY);
    if (!raw) {
      return INITIAL_PROJECT_STATE;
    }
    const parsed = JSON.parse(raw);
    const loadedConfig = { ...INITIAL_PROJECT_STATE.examConfig, ...parsed.examConfig };
    if (!loadedConfig.schoolName || loadedConfig.schoolName === 'THCS TRẦN PHÚ') {
      loadedConfig.schoolName = 'TRƯỜNG TH&THCS BA VÌ';
    }
    if (!loadedConfig.teacherName || loadedConfig.teacherName === 'Nguyễn Văn An') {
      loadedConfig.teacherName = 'Đinh Đăng Hải';
    }
    if (!loadedConfig.departmentName || loadedConfig.departmentName === 'TỔ KHOA HỌC TỰ NHIÊN') {
      loadedConfig.departmentName = 'TỔ KHOA HỌC XÃ HỘI';
    }
    const mergedStructure = {
      ...INITIAL_PROJECT_STATE.examStructure,
      ...parsed.examStructure,
    };
    mergedStructure.maxScore = getStructureMaxScore(mergedStructure);

    let loadedKnowledge = Array.isArray(parsed.extractedKnowledge)
      ? parsed.extractedKnowledge
      : INITIAL_PROJECT_STATE.extractedKnowledge;
    const loadedMatrix = Array.isArray(parsed.matrix)
      ? parsed.matrix
      : INITIAL_PROJECT_STATE.matrix;

    if (sumAllocationTotals(sumKnowledgeAllocations(loadedKnowledge)).total === 0) {
      if (loadedMatrix.length > 0) {
        loadedKnowledge = deriveAllocationFromMatrix(loadedKnowledge, loadedMatrix);
      }
      loadedKnowledge = ensureKnowledgeAllocationInitialized(loadedKnowledge, mergedStructure);
    }

    return {
      ...INITIAL_PROJECT_STATE,
      ...parsed,
      id: parsed.id || INITIAL_PROJECT_STATE.id,
      title: parsed.title || INITIAL_PROJECT_STATE.title,
      status: parsed.status || 'VALID',
      examConfig: loadedConfig,
      examStructure: mergedStructure,
      documents: Array.isArray(parsed.documents) ? parsed.documents : INITIAL_PROJECT_STATE.documents,
      extractedKnowledge: loadedKnowledge,
      matrix: loadedMatrix,
      specification: Array.isArray(parsed.specification) ? parsed.specification : INITIAL_PROJECT_STATE.specification,
      questions: Array.isArray(parsed.questions) ? parsed.questions : INITIAL_PROJECT_STATE.questions,
      answers: Array.isArray(parsed.answers) ? parsed.answers : INITIAL_PROJECT_STATE.answers,
      examVersions: Array.isArray(parsed.examVersions) ? parsed.examVersions : [],
    };
  } catch (e) {
    console.error('Failed to load active project state from localStorage:', e);
    return INITIAL_PROJECT_STATE;
  }
}

export function saveProjectState(state: ProjectState): void {
  try {
    const updated: ProjectState = {
      ...state,
      updatedAt: new Date().toISOString(),
      lastUpdated: new Date().toISOString(),
    };
    localStorage.setItem(CURRENT_PROJECT_KEY, JSON.stringify(updated));

    // Also update in all projects list
    updateProjectInList(updated);
  } catch (e: any) {
    console.warn('Storage quota warning in saveProjectState, stripping heavy doc content:', e);
    try {
      const lightweightDocs = state.documents.map((d) => ({
        ...d,
        fullText: undefined,
        content: undefined,
      }));
      const compressedState: ProjectState = {
        ...state,
        documents: lightweightDocs,
        updatedAt: new Date().toISOString(),
        lastUpdated: new Date().toISOString(),
      };
      localStorage.setItem(CURRENT_PROJECT_KEY, JSON.stringify(compressedState));
      updateProjectInList(compressedState);
    } catch (innerErr) {
      console.error('Failed to save project state even in lightweight mode:', innerErr);
    }
  }
}

export function clearProjectState(): void {
  try {
    localStorage.removeItem(CURRENT_PROJECT_KEY);
  } catch (e) {
    console.error('Failed to clear active project state:', e);
  }
}

// -------------------------------------------------------------
// ALL SAVED PROJECTS MANAGER
// -------------------------------------------------------------

export function loadProjectsList(): ProjectState[] {
  try {
    const raw = localStorage.getItem(ALL_PROJECTS_KEY);
    if (!raw) {
      // Initialize with default project if empty
      const initial = [INITIAL_PROJECT_STATE];
      localStorage.setItem(ALL_PROJECTS_KEY, JSON.stringify(initial));
      return initial;
    }
    const list = JSON.parse(raw);
    return Array.isArray(list) ? list : [INITIAL_PROJECT_STATE];
  } catch (e) {
    console.error('Failed to load projects list:', e);
    return [INITIAL_PROJECT_STATE];
  }
}

export function saveProjectsList(projects: ProjectState[]): void {
  try {
    localStorage.setItem(ALL_PROJECTS_KEY, JSON.stringify(projects));
  } catch (e) {
    console.warn('Failed to save projects list directly, attempting lightweight save:', e);
    try {
      const lightweight = projects.map((p) => ({
        ...p,
        documents: p.documents.map((d) => ({ ...d, fullText: undefined, content: undefined })),
      }));
      localStorage.setItem(ALL_PROJECTS_KEY, JSON.stringify(lightweight));
    } catch (innerErr) {
      console.error('Failed to save lightweight projects list:', innerErr);
    }
  }
}

export function updateProjectInList(project: ProjectState): void {
  const list = loadProjectsList();
  const idx = list.findIndex((p) => p.id === project.id);
  if (idx >= 0) {
    list[idx] = { ...project };
  } else {
    list.unshift({ ...project });
  }
  saveProjectsList(list);
}

export function deleteProjectFromList(id: string): ProjectState[] {
  const list = loadProjectsList();
  const filtered = list.filter((p) => p.id !== id);
  saveProjectsList(filtered);
  return filtered;
}

export function duplicateProject(id: string): ProjectState | null {
  const list = loadProjectsList();
  const source = list.find((p) => p.id === id);
  if (!source) return null;

  const newId = `project-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
  const now = new Date().toISOString();

  const copy: ProjectState = {
    ...JSON.parse(JSON.stringify(source)),
    id: newId,
    title: `Bản sao - ${source.title}`,
    createdAt: now,
    updatedAt: now,
    lastUpdated: now,
    status: 'DRAFT',
  };

  list.unshift(copy);
  saveProjectsList(list);
  return copy;
}

export function renameProject(id: string, newTitle: string): void {
  const list = loadProjectsList();
  const target = list.find((p) => p.id === id);
  if (target) {
    target.title = newTitle;
    target.updatedAt = new Date().toISOString();
    saveProjectsList(list);

    // If currently active, sync it too
    const current = loadProjectState();
    if (current.id === id) {
      current.title = newTitle;
      saveProjectState(current);
    }
  }
}

// -------------------------------------------------------------
// QUESTION BANK MODULE
// -------------------------------------------------------------

function generateDefaultQuestionBank(): QuestionBankItem[] {
  return SAMPLE_QUESTIONS.map((q, idx) => ({
    id: `QB-${idx + 1}`,
    subject: DEFAULT_EXAM_CONFIG.subject,
    grade: DEFAULT_EXAM_CONFIG.grade,
    topic: q.topic,
    knowledgeUnit: q.knowledgeUnit,
    learningOutcome: q.learningOutcome,
    type: q.type,
    level: q.level,
    content: q.content,
    options: q.options,
    statements: q.statements,
    answer: q.correctAnswer,
    score: q.score,
    scoringGuide: q.scoringGuide,
    textbookEvidence: q.textbookEvidence,
    sourceProjectId: 'project-default-khtn7',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    usageCount: 1,
    favorite: idx % 3 === 0, // mark some samples as favorites
    locked: q.locked,
  }));
}

export function loadQuestionBank(): QuestionBankItem[] {
  try {
    const raw = localStorage.getItem(QUESTION_BANK_KEY);
    if (!raw) {
      const defaultBank = generateDefaultQuestionBank();
      localStorage.setItem(QUESTION_BANK_KEY, JSON.stringify(defaultBank));
      return defaultBank;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    console.error('Failed to load question bank:', e);
    return generateDefaultQuestionBank();
  }
}

export function saveQuestionBank(items: QuestionBankItem[]): void {
  try {
    localStorage.setItem(QUESTION_BANK_KEY, JSON.stringify(items));
  } catch (e) {
    console.error('Failed to save question bank:', e);
  }
}

export function addQuestionsToBank(
  questions: Question[],
  examConfig: ExamConfig,
  projectId: string
): number {
  const bank = loadQuestionBank();
  let addedCount = 0;

  for (const q of questions) {
    // Check if duplicate already exists in bank by normalized content
    const isDuplicate = bank.some(
      (b) => b.content.trim().toLowerCase() === q.content.trim().toLowerCase()
    );

    if (!isDuplicate) {
      const newItem: QuestionBankItem = {
        id: `QB-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        subject: examConfig.subject,
        grade: examConfig.grade,
        topic: q.topic,
        knowledgeUnit: q.knowledgeUnit,
        learningOutcome: q.learningOutcome,
        type: q.type,
        level: q.level,
        content: q.content,
        options: q.options,
        statements: q.statements,
        answer: q.correctAnswer,
        score: q.score,
        scoringGuide: q.scoringGuide,
        textbookEvidence: q.textbookEvidence,
        sourceProjectId: projectId,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        usageCount: 1,
        favorite: false,
        locked: q.locked,
      };
      bank.unshift(newItem);
      addedCount++;
    } else {
      // Increment usage count of existing question
      const existing = bank.find(
        (b) => b.content.trim().toLowerCase() === q.content.trim().toLowerCase()
      );
      if (existing) {
        existing.usageCount = (existing.usageCount || 1) + 1;
        existing.updatedAt = new Date().toISOString();
      }
    }
  }

  saveQuestionBank(bank);
  return addedCount;
}

export function toggleQuestionBankFavorite(id: string): QuestionBankItem[] {
  const bank = loadQuestionBank();
  const item = bank.find((b) => b.id === id);
  if (item) {
    item.favorite = !item.favorite;
    item.updatedAt = new Date().toISOString();
    saveQuestionBank(bank);
  }
  return bank;
}

export function deleteQuestionFromBank(id: string): QuestionBankItem[] {
  const bank = loadQuestionBank();
  const filtered = bank.filter((b) => b.id !== id);
  saveQuestionBank(filtered);
  return filtered;
}

// -------------------------------------------------------------
// PROJECT BACKUP & RESTORE (JSON)
// -------------------------------------------------------------

export function exportProjectToJson(project: ProjectState): string {
  const backup: ProjectBackup = {
    schemaVersion: '1.0',
    exportedAt: new Date().toISOString(),
    project: {
      ...project,
      // Keep documents light to avoid huge JSON if base64 PDFs were attached
      documents: project.documents.map((d) => ({
        ...d,
        fullText: d.fullText?.slice(0, 50000), // retain excerpt if needed
        content: undefined,
      })),
    },
  };
  return JSON.stringify(backup, null, 2);
}

export function validateAndParseProjectBackup(
  jsonString: string
): { valid: boolean; error?: string; project?: ProjectState } {
  try {
    const parsed = JSON.parse(jsonString);

    // Support both direct ProjectState and { schemaVersion, project } wrapper
    let candidate: any = parsed;
    if (parsed.schemaVersion && parsed.project) {
      candidate = parsed.project;
    }

    if (!candidate || typeof candidate !== 'object') {
      return { valid: false, error: 'File JSON không chứa dữ liệu hợp lệ.' };
    }

    // Check mandatory fields
    if (!candidate.examConfig || !candidate.examConfig.subject || !candidate.examConfig.grade) {
      return { valid: false, error: 'Thiếu thông tin cấu hình đề (examConfig).' };
    }

    if (!candidate.examStructure || !candidate.examStructure.summary) {
      return { valid: false, error: 'Thiếu cấu trúc đề thi (examStructure).' };
    }

    if (!Array.isArray(candidate.matrix)) {
      return { valid: false, error: 'Dữ liệu Ma trận không hợp lệ.' };
    }

    if (!Array.isArray(candidate.specification)) {
      return { valid: false, error: 'Dữ liệu Bản đặc tả không hợp lệ.' };
    }

    if (!Array.isArray(candidate.questions)) {
      return { valid: false, error: 'Dữ liệu Câu hỏi không hợp lệ.' };
    }

    if (!Array.isArray(candidate.answers)) {
      return { valid: false, error: 'Dữ liệu Đáp án không hợp lệ.' };
    }

    const importedStructure = {
      ...INITIAL_PROJECT_STATE.examStructure,
      ...candidate.examStructure,
    };
    importedStructure.maxScore = getStructureMaxScore(importedStructure);

    let importedKnowledge = Array.isArray(candidate.extractedKnowledge)
      ? candidate.extractedKnowledge
      : INITIAL_PROJECT_STATE.extractedKnowledge;
    if (sumAllocationTotals(sumKnowledgeAllocations(importedKnowledge)).total === 0) {
      if (Array.isArray(candidate.matrix) && candidate.matrix.length > 0) {
        importedKnowledge = deriveAllocationFromMatrix(importedKnowledge, candidate.matrix);
      }
      importedKnowledge = ensureKnowledgeAllocationInitialized(importedKnowledge, importedStructure);
    }

    const restoredProject: ProjectState = {
      ...INITIAL_PROJECT_STATE,
      ...candidate,
      id: candidate.id || `project-imported-${Date.now()}`,
      title: candidate.title || `Đề kiểm tra ${candidate.examConfig.subject} - ${candidate.examConfig.grade}`,
      examStructure: importedStructure,
      extractedKnowledge: importedKnowledge,
      createdAt: candidate.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      lastUpdated: new Date().toISOString(),
      status: candidate.status || 'VALID',
    };

    return { valid: true, project: restoredProject };
  } catch (err: any) {
    return { valid: false, error: 'Lỗi đọc file JSON: ' + (err.message || 'Cấu trúc sai định dạng.') };
  }
}
