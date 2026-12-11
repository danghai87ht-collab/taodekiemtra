import React, { useState, useMemo } from 'react';
import { QuestionBankItem, ProjectState, Question } from '../types/exam';
import {
  Database,
  Search,
  Filter,
  Star,
  Trash2,
  PlusCircle,
  BookOpen,
  Award,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Sparkles,
  Tag,
  Copy,
} from 'lucide-react';
import { formatVNDate } from '../utils/storage';

interface QuestionBankPageProps {
  bank: QuestionBankItem[];
  currentProject: ProjectState;
  onToggleFavorite: (id: string) => void;
  onDeleteQuestion: (id: string) => void;
  onAddQuestionToExam: (item: QuestionBankItem) => void;
  onSaveCurrentExamToBank: (saveAll: boolean) => void;
}

export const QuestionBankPage: React.FC<QuestionBankPageProps> = ({
  bank,
  currentProject,
  onToggleFavorite,
  onDeleteQuestion,
  onAddQuestionToExam,
  onSaveCurrentExamToBank,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterSubject, setFilterSubject] = useState<string>('ALL');
  const [filterGrade, setFilterGrade] = useState<string>('ALL');
  const [filterLevel, setFilterLevel] = useState<string>('ALL');
  const [filterType, setFilterType] = useState<string>('ALL');
  const [filterTopic, setFilterTopic] = useState<string>('ALL');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [notification, setNotification] = useState<string | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const showNotification = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 3500);
  };

  // Distinct values for filter dropdowns
  const subjects = useMemo(() => Array.from(new Set(bank.map((q) => q.subject))).filter(Boolean), [bank]);
  const grades = useMemo(() => Array.from(new Set(bank.map((q) => q.grade))).filter(Boolean), [bank]);
  const topics = useMemo(() => Array.from(new Set(bank.map((q) => q.topic))).filter(Boolean), [bank]);

  // Debounced / filtered questions
  const filteredQuestions = useMemo(() => {
    return bank.filter((q) => {
      if (onlyFavorites && !q.favorite) return false;
      if (filterSubject !== 'ALL' && q.subject !== filterSubject) return false;
      if (filterGrade !== 'ALL' && q.grade !== filterGrade) return false;
      if (filterLevel !== 'ALL' && q.level !== filterLevel) return false;
      if (filterType !== 'ALL' && q.type !== filterType) return false;
      if (filterTopic !== 'ALL' && q.topic !== filterTopic) return false;

      if (searchTerm.trim()) {
        const query = searchTerm.toLowerCase();
        const matchContent = q.content.toLowerCase().includes(query);
        const matchTopic = q.topic.toLowerCase().includes(query);
        const matchUnit = q.knowledgeUnit.toLowerCase().includes(query);
        const matchYccd = q.learningOutcome.toLowerCase().includes(query);
        const matchSource = q.textbookEvidence?.excerpt?.toLowerCase().includes(query);
        if (!matchContent && !matchTopic && !matchUnit && !matchYccd && !matchSource) {
          return false;
        }
      }

      return true;
    });
  }, [bank, searchTerm, filterSubject, filterGrade, filterLevel, filterType, filterTopic, onlyFavorites]);

  const handleClearFilters = () => {
    setSearchTerm('');
    setFilterSubject('ALL');
    setFilterGrade('ALL');
    setFilterLevel('ALL');
    setFilterType('ALL');
    setFilterTopic('ALL');
    setOnlyFavorites(false);
  };

  const checkCompatibility = (q: QuestionBankItem): { compatible: boolean; warning?: string } => {
    if (q.subject !== currentProject.examConfig.subject) {
      return {
        compatible: false,
        warning: `Khác môn học (Câu hỏi: ${q.subject}, Đề hiện tại: ${currentProject.examConfig.subject})`,
      };
    }
    if (q.grade !== currentProject.examConfig.grade) {
      return {
        compatible: false,
        warning: `Khác khối lớp (Câu hỏi: ${q.grade}, Đề hiện tại: ${currentProject.examConfig.grade})`,
      };
    }
    return { compatible: true };
  };

  const handleAddWithCheck = (q: QuestionBankItem) => {
    const comp = checkCompatibility(q);
    if (!comp.compatible) {
      if (!window.confirm(`Cảnh báo tương thích: ${comp.warning}.\nBạn có chắc chắn muốn thêm câu hỏi này vào đề không?`)) {
        return;
      }
    }
    onAddQuestionToExam(q);
    showNotification(`Đã thêm câu hỏi vào đề kiểm tra hiện tại.`);
  };

  const formatLevel = (lvl: string) => {
    switch (lvl) {
      case 'NHAN_BIET':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-800">Nhận biết</span>;
      case 'THONG_HIEU':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800">Thông hiểu</span>;
      case 'VAN_DUNG':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-100 text-purple-800">Vận dụng</span>;
      default:
        return lvl;
    }
  };

  const formatType = (type: string) => {
    switch (type) {
      case 'MULTIPLE_CHOICE':
        return 'Trắc nghiệm (Nhiều lựa chọn)';
      case 'TRUE_FALSE':
        return 'Trắc nghiệm Đúng/Sai';
      case 'SHORT_ANSWER':
        return 'Trả lời ngắn';
      case 'ESSAY':
        return 'Tự luận';
      default:
        return type;
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Database className="w-5 h-5 text-emerald-600" />
            NGÂN HÀNG CÂU HỎI THCS CHUẨN SGK ({bank.length})
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Kho ngữ liệu câu hỏi được trích xuất và đối chiếu từ Sách giáo khoa Kết nối tri thức. Dễ dàng tái sử dụng cho các kỳ thi.
          </p>
        </div>

        {/* Action Buttons to save from current exam */}
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => {
              onSaveCurrentExamToBank(true);
              showNotification(`Đã lưu ${currentProject.questions.length} câu của đề hiện tại vào ngân hàng.`);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            Lưu đề hiện tại vào ngân hàng
          </button>
        </div>
      </div>

      {notification && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-300 text-emerald-800 rounded-xl text-xs font-semibold flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          {notification}
        </div>
      )}

      {/* Filter and Search Panel */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
        {/* Search bar */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Tìm kiếm theo từ khóa câu hỏi, chủ đề, bài học, Yêu cầu cần đạt hoặc trích dẫn SGK..."
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              className="absolute right-3 top-2.5 text-xs text-slate-400 hover:text-slate-600"
            >
              ✕
            </button>
          )}
        </div>

        {/* Filters Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
          {/* Filter Môn */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">MÔN HỌC</label>
            <select
              value={filterSubject}
              onChange={(e) => setFilterSubject(e.target.value)}
              className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs"
            >
              <option value="ALL">Tất cả môn</option>
              {subjects.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          {/* Filter Lớp */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">KHỐI LỚP</label>
            <select
              value={filterGrade}
              onChange={(e) => setFilterGrade(e.target.value)}
              className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs"
            >
              <option value="ALL">Tất cả lớp</option>
              {grades.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>

          {/* Filter Mức độ */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">MỨC ĐỘ</label>
            <select
              value={filterLevel}
              onChange={(e) => setFilterLevel(e.target.value)}
              className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs"
            >
              <option value="ALL">Tất cả mức độ</option>
              <option value="NHAN_BIET">Nhận biết</option>
              <option value="THONG_HIEU">Thông hiểu</option>
              <option value="VAN_DUNG">Vận dụng</option>
            </select>
          </div>

          {/* Filter Loại câu */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">LOẠI CÂU</label>
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs"
            >
              <option value="ALL">Tất cả dạng</option>
              <option value="MULTIPLE_CHOICE">Nhiều lựa chọn</option>
              <option value="TRUE_FALSE">Đúng/Sai</option>
              <option value="SHORT_ANSWER">Trả lời ngắn</option>
              <option value="ESSAY">Tự luận</option>
            </select>
          </div>

          {/* Filter Chủ đề */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">CHỦ ĐỀ</label>
            <select
              value={filterTopic}
              onChange={(e) => setFilterTopic(e.target.value)}
              className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs"
            >
              <option value="ALL">Tất cả chủ đề</option>
              {topics.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          {/* Toggle Favorites & Reset Button */}
          <div className="flex items-end gap-2">
            <button
              onClick={() => setOnlyFavorites((prev) => !prev)}
              className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-bold border transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                onlyFavorites
                  ? 'bg-amber-100 border-amber-300 text-amber-800'
                  : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Star className={`w-3.5 h-3.5 ${onlyFavorites ? 'fill-amber-500 text-amber-500' : ''}`} />
              Yêu thích
            </button>

            <button
              onClick={handleClearFilters}
              className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg text-xs font-semibold cursor-pointer shrink-0"
              title="Xóa bộ lọc"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Results Counter */}
      <div className="flex items-center justify-between text-xs text-slate-500 px-1">
        <span>Hiển thị {filteredQuestions.length} / {bank.length} câu hỏi</span>
        <span>Môn đang chọn cho đề hiện tại: <strong>{currentProject.examConfig.subject} ({currentProject.examConfig.grade})</strong></span>
      </div>

      {/* Questions List Cards */}
      <div className="space-y-4">
        {filteredQuestions.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center text-slate-400 text-xs space-y-2">
            <Database className="w-8 h-8 mx-auto text-slate-300" />
            <p className="font-semibold text-slate-600">Không tìm thấy câu hỏi phù hợp.</p>
            <p>Hãy thử xóa bớt bộ lọc hoặc nhập từ khóa tìm kiếm khác.</p>
          </div>
        ) : (
          filteredQuestions.map((q) => {
            const isDeleting = deleteConfirmId === q.id;

            return (
              <div
                key={q.id}
                className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs hover:border-slate-300 transition-all space-y-3 relative"
              >
                {/* Card Top Header */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold text-slate-900 bg-slate-100 px-2.5 py-0.5 rounded">
                      {q.subject} - {q.grade}
                    </span>
                    <span className="text-xs font-medium text-slate-600 bg-slate-50 px-2 py-0.5 rounded border border-slate-200">
                      {formatType(q.type)}
                    </span>
                    {formatLevel(q.level)}
                    <span className="text-xs font-bold text-blue-700">{q.score} điểm</span>
                  </div>

                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-slate-400 text-[11px]">Đã sử dụng {q.usageCount || 1} lần</span>

                    {/* Toggle Favorite */}
                    <button
                      onClick={() => onToggleFavorite(q.id)}
                      className="p-1 hover:bg-amber-50 rounded-lg text-slate-400 hover:text-amber-500 cursor-pointer"
                      title={q.favorite ? 'Bỏ yêu thích' : 'Đánh dấu yêu thích'}
                    >
                      <Star
                        className={`w-4 h-4 ${
                          q.favorite ? 'fill-amber-400 text-amber-500' : 'text-slate-400'
                        }`}
                      />
                    </button>

                    {/* Add to current Exam */}
                    <button
                      onClick={() => handleAddWithCheck(q)}
                      className="inline-flex items-center gap-1 px-3 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold rounded-lg text-xs cursor-pointer border border-blue-200"
                    >
                      <PlusCircle className="w-3.5 h-3.5" /> Thêm vào đề
                    </button>

                    {/* Delete Question */}
                    <button
                      onClick={() => setDeleteConfirmId(q.id)}
                      className="p-1 hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded-lg cursor-pointer"
                      title="Xóa câu hỏi khỏi ngân hàng"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Topic & YCCD Info */}
                <div className="text-xs text-slate-600 space-y-0.5 bg-slate-50/70 p-2.5 rounded-xl border border-slate-100">
                  <div className="font-semibold text-slate-800">
                    Chủ đề: {q.topic} • Đơn vị kiến thức: {q.knowledgeUnit}
                  </div>
                  <div className="text-[11px] text-slate-500 italic">
                    Yêu cầu cần đạt: {q.learningOutcome}
                  </div>
                </div>

                {/* Question Content */}
                <div className="text-sm font-semibold text-slate-900 leading-relaxed">
                  {q.content}
                </div>

                {/* Options if Multiple Choice */}
                {q.type === 'MULTIPLE_CHOICE' && q.options && q.options.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-xs">
                    {q.options.map((opt, oIdx) => {
                      const isCorrect = q.answer?.toUpperCase().startsWith(String.fromCharCode(65 + oIdx));
                      return (
                        <div
                          key={oIdx}
                          className={`p-2 rounded-lg border ${
                            isCorrect
                              ? 'bg-emerald-50 border-emerald-300 font-bold text-emerald-900'
                              : 'bg-white border-slate-200 text-slate-700'
                          }`}
                        >
                          {opt}
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Statements if True/False */}
                {q.type === 'TRUE_FALSE' && q.statements && (
                  <div className="space-y-1 text-xs pt-1">
                    {q.statements.map((st) => (
                      <div
                        key={st.id}
                        className="flex items-center justify-between p-1.5 bg-slate-50 rounded border border-slate-200"
                      >
                        <span>
                          <strong>{st.label})</strong> {st.text}
                        </span>
                        <span
                          className={`font-bold px-2 py-0.5 rounded text-[11px] ${
                            st.correct
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {st.correct ? 'ĐÚNG' : 'SAI'}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Answer Key & SGK Trace */}
                <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between text-xs text-slate-500 gap-2">
                  <div className="font-bold text-emerald-700 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    Đáp án: {q.answer}
                  </div>

                  {q.textbookEvidence && (
                    <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
                      <BookOpen className="w-3.5 h-3.5 text-slate-400" />
                      <span>
                        Nguồn: {q.textbookEvidence.fileName}
                        {q.textbookEvidence.page ? ` (Trang ${q.textbookEvidence.page})` : ''}
                      </span>
                    </div>
                  )}
                </div>

                {/* Confirm Delete Overlay */}
                {isDeleting && (
                  <div className="absolute inset-0 bg-white/95 backdrop-blur-2xs rounded-2xl p-4 flex flex-col justify-center items-center text-center space-y-2 z-20 animate-in fade-in">
                    <div className="text-xs font-bold text-slate-900">
                      Xác nhận xóa câu hỏi này khỏi ngân hàng?
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setDeleteConfirmId(null)}
                        className="px-3 py-1 bg-slate-100 text-slate-700 text-xs font-semibold rounded-lg cursor-pointer"
                      >
                        Hủy
                      </button>
                      <button
                        onClick={() => {
                          onDeleteQuestion(q.id);
                          setDeleteConfirmId(null);
                          showNotification('Đã xóa câu hỏi khỏi ngân hàng.');
                        }}
                        className="px-3 py-1 bg-rose-600 text-white text-xs font-semibold rounded-lg cursor-pointer"
                      >
                        Xóa vĩnh viễn
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
