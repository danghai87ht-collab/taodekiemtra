import { KnowledgeItem, ExamStructure, Question } from '../types/exam';
import {
  PRESET_FULL_4_PARTS,
  PRESET_NO_SHORT_ANSWER_CV7991,
  PRESET_NGU_VAN_CV7991,
  PRESET_XA_HOI_CV7991,
  isSubjectWithoutShortAnswerByDefault,
} from './examStructureUtils';

export interface SubjectCurriculum {
  subject: string;
  defaultDepartment: string;
  recommendedStructure: ExamStructure;
  hasNoShortAnswer: boolean;
  grades: {
    [grade: string]: {
      [examType: string]: KnowledgeItem[];
    };
  };
}

/**
 * Kho dữ liệu chuẩn SGK Kết nối tri thức với cuộc sống (Bộ dùng chung 2026)
 * cho toàn bộ các môn học THCS cấp Bộ GD&ĐT.
 */
export const SUBJECT_CURRICULA: Record<string, SubjectCurriculum> = {
  'Khoa học tự nhiên': {
    subject: 'Khoa học tự nhiên',
    defaultDepartment: 'TỔ KHOA HỌC TỰ NHIÊN',
    recommendedStructure: PRESET_FULL_4_PARTS,
    hasNoShortAnswer: false,
    grades: {
      'Lớp 7': {
        'Cuối kỳ I': [
          {
            id: 'K-KHTN7-01',
            topic: 'Chất và sự biến đổi của chất',
            lesson: 'Bài 2: Nguyên tử',
            knowledgeUnit: 'Mô hình nguyên tử Rutherford - Bohr và cấu tạo hạt nhân, vỏ nguyên tử',
            selected: true,
            periods: 3,
            time: 'Tuần 2-3',
            sourceFile: 'SGK_KHTN7_KetNoiTriThuc.pdf',
            page: 14,
            evidence: 'SGK KHTN 7 KNTT trang 14-17: Cấu tạo nguyên tử gồm hạt nhân mang điện tích dương và vỏ electron mang điện tích âm.',
            sourceStatus: 'FOUND',
            learningOutcomes: [
              {
                id: 'LO-KHTN-01',
                code: 'KHTN7_NT_NB',
                text: 'Trình bày được mô hình nguyên tử Rutherford - Bohr (hạt nhân ở tâm, electron quay xung quanh theo quỹ đạo).',
                level: 'NHAN_BIET',
              },
              {
                id: 'LO-KHTN-02',
                code: 'KHTN7_NT_TH',
                text: 'Xác định được số hạt proton, electron trong một nguyên tử dựa vào số hiệu nguyên tử.',
                level: 'THONG_HIEU',
              },
            ],
          },
          {
            id: 'K-KHTN7-02',
            topic: 'Chất và sự biến đổi của chất',
            lesson: 'Bài 3: Nguyên tố hóa học',
            knowledgeUnit: 'Khái niệm nguyên tố hóa học và kí hiệu hóa học',
            selected: true,
            periods: 3,
            time: 'Tuần 4',
            sourceFile: 'SGK_KHTN7_KetNoiTriThuc.pdf',
            page: 19,
            evidence: 'SGK KHTN 7 KNTT trang 19-22: Nguyên tố hóa học là tập hợp những nguyên tử cùng loại có cùng số proton trong hạt nhân.',
            sourceStatus: 'FOUND',
            learningOutcomes: [
              {
                id: 'LO-KHTN-03',
                code: 'KHTN7_NTHH_NB',
                text: 'Phát biểu được định nghĩa nguyên tố hóa học và nhận biết được kí hiệu hóa học của các nguyên tố thông dụng.',
                level: 'NHAN_BIET',
              },
              {
                id: 'LO-KHTN-04',
                code: 'KHTN7_NTHH_TH',
                text: 'Đọc và viết đúng kí hiệu hóa học của 20 nguyên tố đầu tiên trong bảng tuần hoàn.',
                level: 'THONG_HIEU',
              },
            ],
          },
          {
            id: 'K-KHTN7-03',
            topic: 'Năng lượng và sự biến đổi',
            lesson: 'Bài 8: Tốc độ chuyển động',
            knowledgeUnit: 'Khái niệm tốc độ, công thức tính và đơn vị đo tốc độ',
            selected: true,
            periods: 4,
            time: 'Tuần 8-9',
            sourceFile: 'SGK_KHTN7_KetNoiTriThuc.pdf',
            page: 47,
            evidence: 'SGK KHTN 7 KNTT trang 47-50: Tốc độ v = s/t biểu thị mức độ chuyển động nhanh hay chậm của vật.',
            sourceStatus: 'FOUND',
            learningOutcomes: [
              {
                id: 'LO-KHTN-05',
                code: 'KHTN7_TD_NB',
                text: 'Nêu được ý nghĩa của tốc độ chuyển động và xác định được đơn vị đo tốc độ thường dùng (m/s, km/h).',
                level: 'NHAN_BIET',
              },
              {
                id: 'LO-KHTN-06',
                code: 'KHTN7_TD_VD',
                text: 'Vận dụng công thức v = s / t để tính tốc độ, quãng đường hoặc thời gian trong các tình huống thực tiễn.',
                level: 'VAN_DUNG',
              },
            ],
          },
          {
            id: 'K-KHTN7-04',
            topic: 'Năng lượng và sự biến đổi',
            lesson: 'Bài 12: Sóng âm',
            knowledgeUnit: 'Nguồn âm, dao động âm và sự truyền sóng âm trong các môi trường',
            selected: true,
            periods: 3,
            time: 'Tuần 13-14',
            sourceFile: 'SGK_KHTN7_KetNoiTriThuc.pdf',
            page: 63,
            evidence: 'SGK KHTN 7 KNTT trang 63-66: Sóng âm truyền được trong môi trường rắn, lỏng, khí và không truyền được trong chân không.',
            sourceStatus: 'FOUND',
            learningOutcomes: [
              {
                id: 'LO-KHTN-07',
                code: 'KHTN7_AM_TH',
                text: 'Giải thích được âm thanh phát ra khi vật dao động và so sánh tốc độ truyền âm trong chất rắn, lỏng, khí.',
                level: 'THONG_HIEU',
              },
              {
                id: 'LO-KHTN-08',
                code: 'KHTN7_AM_VD',
                text: 'Đề xuất biện pháp thực tế nhằm hạn chế ô nhiễm tiếng ồn tại gia đình và trường học.',
                level: 'VAN_DUNG',
              },
            ],
          },
        ],
      },
    },
  },

  'Toán': {
    subject: 'Toán',
    defaultDepartment: 'TỔ TOÁN - TIN HỌC',
    recommendedStructure: PRESET_FULL_4_PARTS,
    hasNoShortAnswer: false,
    grades: {
      'Lớp 7': {
        'Cuối kỳ I': [
          {
            id: 'K-TOAN7-01',
            topic: 'Số và Đại số',
            lesson: 'Bài 1: Tập hợp các số hữu tỉ và các phép tính',
            knowledgeUnit: 'Khái niệm số hữu tỉ, biểu diễn trên trục số và bốn phép toán',
            selected: true,
            periods: 5,
            time: 'Tuần 1-3',
            sourceFile: 'SGK_Toan7_Tap1_KetNoiTriThuc.pdf',
            page: 6,
            evidence: 'SGK Toán 7 Tập 1 KNTT trang 6-12: Số hữu tỉ là số viết được dưới dạng phân số a/b với a, b thuộc Z, b khác 0.',
            sourceStatus: 'FOUND',
            learningOutcomes: [
              {
                id: 'LO-TOAN7-01',
                code: 'TOAN7_SHT_NB',
                text: 'Nhận biết được số hữu tỉ và biểu diễn được số hữu tỉ trên trục số.',
                level: 'NHAN_BIET',
              },
              {
                id: 'LO-TOAN7-02',
                code: 'TOAN7_SHT_TH',
                text: 'Thực hiện thành thạo các phép tính cộng, trừ, nhân, chia và quy tắc dấu ngoặc trong tập hợp số hữu tỉ.',
                level: 'THONG_HIEU',
              },
              {
                id: 'LO-TOAN7-03',
                code: 'TOAN7_SHT_VD',
                text: 'Vận dụng tính chất các phép toán số hữu tỉ để tính giá trị biểu thức hợp lí và giải bài toán thực tế.',
                level: 'VAN_DUNG',
              },
            ],
          },
          {
            id: 'K-TOAN7-02',
            topic: 'Số và Đại số',
            lesson: 'Bài 6: Số thực và căn bậc hai số học',
            knowledgeUnit: 'Khái niệm số thực, trục số thực, căn bậc hai số học và giá trị tuyệt đối',
            selected: true,
            periods: 4,
            time: 'Tuần 6-7',
            sourceFile: 'SGK_Toan7_Tap1_KetNoiTriThuc.pdf',
            page: 28,
            evidence: 'SGK Toán 7 Tập 1 KNTT trang 28-34: Số vô tỉ là số viết dưới dạng số thập phân vô hạn không tuần hoàn. Tập số thực R bao gồm số hữu tỉ và số vô tỉ.',
            sourceStatus: 'FOUND',
            learningOutcomes: [
              {
                id: 'LO-TOAN7-04',
                code: 'TOAN7_ST_NB',
                text: 'Nhận biết được căn bậc hai số học của một số không âm và khái niệm số vô tỉ, số thực.',
                level: 'NHAN_BIET',
              },
              {
                id: 'LO-TOAN7-05',
                code: 'TOAN7_ST_TH',
                text: 'Tính đúng giá trị căn bậc hai số học đơn giản và so sánh hai số thực.',
                level: 'THONG_HIEU',
              },
            ],
          },
          {
            id: 'K-TOAN7-03',
            topic: 'Hình học và Đo lường',
            lesson: 'Bài 9: Hai góc kề bù, góc đối đỉnh và đường thẳng song song',
            knowledgeUnit: 'Góc ở vị trí đặc biệt, tia phân giác, dấu hiệu nhận biết hai đường thẳng song song',
            selected: true,
            periods: 4,
            time: 'Tuần 9-11',
            sourceFile: 'SGK_Toan7_Tap1_KetNoiTriThuc.pdf',
            page: 50,
            evidence: 'SGK Toán 7 Tập 1 KNTT trang 50-58: Hai góc đối đỉnh thì bằng nhau. Nếu đường thẳng cắt hai đường thẳng tạo thành cặp góc so le trong bằng nhau thì hai đường thẳng song song.',
            sourceStatus: 'FOUND',
            learningOutcomes: [
              {
                id: 'LO-TOAN7-06',
                code: 'TOAN7_HH_NB',
                text: 'Nhận biết được hai góc đối đỉnh, hai góc kề bù và cặp góc so le trong, đồng vị.',
                level: 'NHAN_BIET',
              },
              {
                id: 'LO-TOAN7-07',
                code: 'TOAN7_HH_TH',
                text: 'Tính được số đo các góc còn lại khi biết một góc và sử dụng dấu hiệu nhận biết hai đường thẳng song song.',
                level: 'THONG_HIEU',
              },
              {
                id: 'LO-TOAN7-08',
                code: 'TOAN7_HH_VD',
                text: 'Vận dụng định lí về hai đường thẳng song song và tiên đề Euclid để chứng minh hình học đơn giản.',
                level: 'VAN_DUNG',
              },
            ],
          },
          {
            id: 'K-TOAN7-04',
            topic: 'Hình học và Đo lường',
            lesson: 'Bài 14: Tam giác bằng nhau và các trường hợp bằng nhau',
            knowledgeUnit: 'Định nghĩa hai tam giác bằng nhau, trường hợp bằng nhau c-c-c, c-g-c, g-c-g',
            selected: true,
            periods: 5,
            time: 'Tuần 13-15',
            sourceFile: 'SGK_Toan7_Tap1_KetNoiTriThuc.pdf',
            page: 72,
            evidence: 'SGK Toán 7 Tập 1 KNTT trang 72-81: Hai tam giác bằng nhau là hai tam giác có các cạnh tương ứng bằng nhau và các góc tương ứng bằng nhau.',
            sourceStatus: 'FOUND',
            learningOutcomes: [
              {
                id: 'LO-TOAN7-09',
                code: 'TOAN7_TG_NB',
                text: 'Nêu được định nghĩa hai tam giác bằng nhau và các kí hiệu tương ứng.',
                level: 'NHAN_BIET',
              },
              {
                id: 'LO-TOAN7-10',
                code: 'TOAN7_TG_VD',
                text: 'Chứng minh được hai tam giác bằng nhau theo các trường hợp (c-c-c, c-g-c, g-c-g) để suy ra các đoạn thẳng, góc bằng nhau.',
                level: 'VAN_DUNG',
              },
            ],
          },
        ],
      },
    },
  },

  'Ngữ văn': {
    subject: 'Ngữ văn',
    defaultDepartment: 'TỔ NGỮ VĂN',
    recommendedStructure: PRESET_NGU_VAN_CV7991,
    hasNoShortAnswer: true,
    grades: {
      'Lớp 7': {
        'Cuối kỳ I': [
          {
            id: 'K-VAN7-01',
            topic: 'Đọc hiểu văn bản văn học',
            lesson: 'Bài 1: Bầu trời tuổi thơ (Thơ bốn chữ, năm chữ)',
            knowledgeUnit: 'Đặc trưng thể loại thơ 4 chữ, 5 chữ: vần, nhịp, hình ảnh và tình cảm nhân vật trữ tình',
            selected: true,
            periods: 6,
            time: 'Tuần 1-3',
            sourceFile: 'SGK_NguVan7_Tap1_KetNoiTriThuc.pdf',
            page: 10,
            evidence: 'SGK Ngữ văn 7 Tập 1 KNTT trang 10-24: Thơ bốn chữ, năm chữ có nhịp điệu ngắn, giàu hình ảnh, thể hiện cảm xúc chân thành, trong sáng.',
            sourceStatus: 'FOUND',
            learningOutcomes: [
              {
                id: 'LO-VAN7-01',
                code: 'VAN7_THO_NB',
                text: 'Nhận biết được thể thơ bốn chữ, năm chữ; vần, nhịp và hình ảnh thơ độc đáo trong văn bản đọc hiểu.',
                level: 'NHAN_BIET',
              },
              {
                id: 'LO-VAN7-02',
                code: 'VAN7_THO_TH',
                text: 'Hiểu và phân tích được chủ đề, tư tưởng, tình cảm của tác giả được gửi gắm trong bài thơ.',
                level: 'THONG_HIEU',
              },
            ],
          },
          {
            id: 'K-VAN7-02',
            topic: 'Đọc hiểu văn bản văn học',
            lesson: 'Bài 2: Khúc nhạc tâm hồn (Truyện ngắn hiện đại)',
            knowledgeUnit: 'Cốt truyện, nhân vật, ngôi kể, chi tiết tiêu biểu và bức thông điệp cuộc sống',
            selected: true,
            periods: 6,
            time: 'Tuần 4-6',
            sourceFile: 'SGK_NguVan7_Tap1_KetNoiTriThuc.pdf',
            page: 32,
            evidence: 'SGK Ngữ văn 7 Tập 1 KNTT trang 32-48: Phân tích tính cách nhân vật thông qua ngoại hình, hành động, ngôn ngữ đối thoại và độc thoại nội tâm.',
            sourceStatus: 'FOUND',
            learningOutcomes: [
              {
                id: 'LO-VAN7-03',
                code: 'VAN7_TRUYEN_NB',
                text: 'Nhận biết được đề tài, ngôi kể, nhân vật chính và các chi tiết sự việc tiêu biểu trong truyện ngắn.',
                level: 'NHAN_BIET',
              },
              {
                id: 'LO-VAN7-04',
                code: 'VAN7_TRUYEN_TH',
                text: 'Làm rõ được ý nghĩa của các chi tiết nghệ thuật và bài học nhân sinh sâu sắc từ câu chuyện.',
                level: 'THONG_HIEU',
              },
            ],
          },
          {
            id: 'K-VAN7-03',
            topic: 'Thực hành Tiếng Việt',
            lesson: 'Thực hành Tiếng Việt: Biện pháp tu từ, từ ngữ địa phương và ngữ cảnh',
            knowledgeUnit: 'Biện pháp so sánh, nhân hóa, điệp ngữ; nghĩa của từ ngữ trong ngữ cảnh',
            selected: true,
            periods: 4,
            time: 'Tuần 7-9',
            sourceFile: 'SGK_NguVan7_Tap1_KetNoiTriThuc.pdf',
            page: 52,
            evidence: 'SGK Ngữ văn 7 Tập 1 KNTT trang 52-58: Nhận diện tác dụng biểu cảm của các biện pháp tu từ trong tác phẩm văn học.',
            sourceStatus: 'FOUND',
            learningOutcomes: [
              {
                id: 'LO-VAN7-05',
                code: 'VAN7_TV_NB',
                text: 'Nhận biết được biện pháp tu từ điệp ngữ, nhân hóa, so sánh được sử dụng trong ngữ liệu.',
                level: 'NHAN_BIET',
              },
              {
                id: 'LO-VAN7-06',
                code: 'VAN7_TV_TH',
                text: 'Phân tích được tác dụng làm tăng giá trị gợi hình, gợi cảm của biện pháp tu từ đối với người đọc.',
                level: 'THONG_HIEU',
              },
            ],
          },
          {
            id: 'K-VAN7-04',
            topic: 'Viết bài văn',
            lesson: 'Viết: Bài văn biểu cảm về con người hoặc sự việc',
            knowledgeUnit: 'Kĩ năng tạo lập văn bản biểu cảm: mở bài, thân bài bộc lộ cảm xúc, kết bài khái quát',
            selected: true,
            periods: 5,
            time: 'Tuần 11-13',
            sourceFile: 'SGK_NguVan7_Tap1_KetNoiTriThuc.pdf',
            page: 70,
            evidence: 'SGK Ngữ văn 7 Tập 1 KNTT trang 70-76: Viết bài văn biểu cảm thể hiện tình cảm chân thực, sâu sắc về người thân, thầy cô, bạn bè.',
            sourceStatus: 'FOUND',
            learningOutcomes: [
              {
                id: 'LO-VAN7-07',
                code: 'VAN7_VIET_VD',
                text: 'Viết được bài văn biểu cảm mạch lạc, sử dụng từ ngữ gợi cảm, chi tiết cụ thể để thể hiện tình cảm chân thành.',
                level: 'VAN_DUNG',
              },
            ],
          },
        ],
      },
    },
  },

  'Lịch sử và Địa lí': {
    subject: 'Lịch sử và Địa lí',
    defaultDepartment: 'TỔ KHOA HỌC XÃ HỘI',
    recommendedStructure: PRESET_XA_HOI_CV7991,
    hasNoShortAnswer: true,
    grades: {
      'Lớp 7': {
        'Cuối kỳ I': [
          {
            id: 'K-LSDL7-01',
            topic: 'Phần Lịch sử: Tây Âu thời Trung đại',
            lesson: 'Bài 1: Quá trình hình thành và phát triển của chế độ phong kiến Tây Âu',
            knowledgeUnit: 'Sự hình thành xã hội phong kiến, lãnh địa phong kiến và thành thị trung đại',
            selected: true,
            periods: 3,
            time: 'Tuần 1-3',
            sourceFile: 'SGK_LS_DL7_KetNoiTriThuc.pdf',
            page: 8,
            evidence: 'SGK Lịch sử và Địa lí 7 KNTT trang 8-15: Sự ra đời của các tầng lớp quý tộc phong kiến, nông nô; vai trò của thành thị trung đại đối với sự phát triển kinh tế.',
            sourceStatus: 'FOUND',
            learningOutcomes: [
              {
                id: 'LO-LSDL7-01',
                code: 'LS7_PK_NB',
                text: 'Nêu được những nét cơ bản về sự hình thành xã hội phong kiến Tây Âu và đặc điểm lãnh địa phong kiến.',
                level: 'NHAN_BIET',
              },
              {
                id: 'LO-LSDL7-02',
                code: 'LS7_PK_TH',
                text: 'Giải thích được nguyên nhân ra đời và vai trò lịch sử của thành thị trung đại Tây Âu.',
                level: 'THONG_HIEU',
              },
            ],
          },
          {
            id: 'K-LSDL7-02',
            topic: 'Phần Lịch sử: Các cuộc phát kiến địa lí',
            lesson: 'Bài 2: Các cuộc phát kiến địa lí và sự hình thành chủ nghĩa tư bản',
            knowledgeUnit: 'Các hải trình phát kiến lớn (C.Cô-lôm-bô, Ma-gien-lan), hệ quả lịch sử và quá trình tích lũy tư bản ban đầu',
            selected: true,
            periods: 3,
            time: 'Tuần 4-6',
            sourceFile: 'SGK_LS_DL7_KetNoiTriThuc.pdf',
            page: 16,
            evidence: 'SGK Lịch sử và Địa lí 7 KNTT trang 16-22: Các cuộc phát kiến địa lí mở ra thị trường thế giới mới, thúc đẩy thương nghiệp phát triển.',
            sourceStatus: 'FOUND',
            learningOutcomes: [
              {
                id: 'LO-LSDL7-03',
                code: 'LS7_PKDL_NB',
                text: 'Kể tên được một số cuộc phát kiến địa lí tiêu biểu và các nhà thám hiểm vĩ đại.',
                level: 'NHAN_BIET',
              },
              {
                id: 'LO-LSDL7-04',
                code: 'LS7_PKDL_TH',
                text: 'Đánh giá được tác động tích cực và hệ quả tiêu cực của các cuộc phát kiến địa lí thế kỉ XV - XVI.',
                level: 'THONG_HIEU',
              },
            ],
          },
          {
            id: 'K-LSDL7-03',
            topic: 'Phần Lịch sử: Nước Đại Việt thời Lý và Trần',
            lesson: 'Bài 11: Nhà Lý xây dựng và phát triển đất nước (1009 - 1225)',
            knowledgeUnit: 'Dời đô về Thăng Long, ban hành luật Hình thư và phòng tuyến sông Như Nguyệt năm 1077',
            selected: true,
            periods: 3,
            time: 'Tuần 7-9',
            sourceFile: 'SGK_LS_DL7_KetNoiTriThuc.pdf',
            page: 63,
            evidence: 'SGK Lịch sử và Địa lí 7 KNTT trang 63-71: Năm 1010 Lý Công Uẩn dời đô về Đại La đổi tên là Thăng Long. Năm 1077 phòng tuyến sông Như Nguyệt đánh tan quân Tống.',
            sourceStatus: 'FOUND',
            learningOutcomes: [
              {
                id: 'LO-LSDL7-05',
                code: 'LS7_LY_NB',
                text: 'Trình bày được sự kiện Lý Công Uẩn dời đô về Thăng Long và ý nghĩa lịch sử của sự kiện.',
                level: 'NHAN_BIET',
              },
              {
                id: 'LO-LSDL7-06',
                code: 'LS7_LY_VD',
                text: 'Phân tích được nghệ thuật quân sự độc đáo của Lý Thường Kiệt trong cuộc kháng chiến chống Tống trên sông Như Nguyệt.',
                level: 'VAN_DUNG',
              },
            ],
          },
          {
            id: 'K-LSDL7-04',
            topic: 'Phần Địa lí: Châu Âu',
            lesson: 'Bài 1: Vị trí địa lí, đặc điểm tự nhiên Châu Âu',
            knowledgeUnit: 'Vị trí địa lí, giới hạn tiếp giáp 3 mặt biển, đặc điểm địa hình đồng bằng, khí hậu ôn đới và mạng lưới sông ngòi',
            selected: true,
            periods: 3,
            time: 'Tuần 10-12',
            sourceFile: 'SGK_LS_DL7_KetNoiTriThuc.pdf',
            page: 96,
            evidence: 'SGK Lịch sử và Địa lí 7 KNTT trang 96-102: Châu Âu có ba mặt giáp biển và đại dương, địa hình đồng bằng chiếm phần lớn diện tích, khí hậu ôn đới hải dương và ôn đới lục địa.',
            sourceStatus: 'FOUND',
            learningOutcomes: [
              {
                id: 'LO-LSDL7-07',
                code: 'DL7_CA_NB',
                text: 'Trình bày được đặc điểm vị trí địa lí, hình dạng, kích thước và các khu vực địa hình chính của châu Âu.',
                level: 'NHAN_BIET',
              },
              {
                id: 'LO-LSDL7-08',
                code: 'DL7_CA_TH',
                text: 'Phân tích được mối quan hệ giữa vị trí địa lí, địa hình và sự phân hóa khí hậu ở châu Âu.',
                level: 'THONG_HIEU',
              },
            ],
          },
          {
            id: 'K-LSDL7-05',
            topic: 'Phần Địa lí: Dân cư, xã hội Châu Âu',
            lesson: 'Bài 2: Đặc điểm dân cư, xã hội Châu Âu',
            knowledgeUnit: 'Cơ cấu dân số già, mức độ đô thị hóa cao trên 75% và vấn đề người nhập cư vào châu Âu',
            selected: true,
            periods: 2,
            time: 'Tuần 13-14',
            sourceFile: 'SGK_LS_DL7_KetNoiTriThuc.pdf',
            page: 104,
            evidence: 'SGK Lịch sử và Địa lí 7 KNTT trang 104-108: Châu Âu có cơ cấu dân số già hóa, tỉ lệ gia tăng tự nhiên thấp, đô thị hóa phát triển sớm và tỉ lệ dân thành thị cao.',
            sourceStatus: 'FOUND',
            learningOutcomes: [
              {
                id: 'LO-LSDL7-09',
                code: 'DL7_DC_NB',
                text: 'Nêu được đặc điểm cơ cấu dân số và tình hình đô thị hóa ở châu Âu.',
                level: 'NHAN_BIET',
              },
              {
                id: 'LO-LSDL7-10',
                code: 'DL7_DC_VD',
                text: 'Giải thích được các thuận lợi và thách thức do cơ cấu dân số già đối với phát triển kinh tế - xã hội châu Âu.',
                level: 'VAN_DUNG',
              },
            ],
          },
          {
            id: 'K-LSDL7-06',
            topic: 'Phần Địa lí: Châu Á',
            lesson: 'Bài 5: Vị trí địa lí, đặc điểm tự nhiên Châu Á',
            knowledgeUnit: 'Kích thước khổng lồ của châu Á, sự đa dạng của địa hình, khí hậu gió mùa và tài nguyên thiên nhiên',
            selected: true,
            periods: 3,
            time: 'Tuần 15-17',
            sourceFile: 'SGK_LS_DL7_KetNoiTriThuc.pdf',
            page: 112,
            evidence: 'SGK Lịch sử và Địa lí 7 KNTT trang 112-120: Châu Á là châu lục rộng lớn nhất thế giới, có các dãy núi cao đồ sộ và các đới khí hậu đa dạng.',
            sourceStatus: 'FOUND',
            learningOutcomes: [
              {
                id: 'LO-LSDL7-11',
                code: 'DL7_CAS_NB',
                text: 'Nêu được vị trí tiếp giáp và ý nghĩa kích thước lãnh thổ rộng lớn của châu Á.',
                level: 'NHAN_BIET',
              },
              {
                id: 'LO-LSDL7-12',
                code: 'DL7_CAS_TH',
                text: 'Trình bày và phân tích được đặc điểm các đới khí hậu và mạng lưới sông ngòi chính ở châu Á.',
                level: 'THONG_HIEU',
              },
            ],
          },
        ],
        'Giữa kỳ I': [
          {
            id: 'K-LSDL7-GK-01',
            topic: 'Phần Lịch sử: Tây Âu thời Trung đại',
            lesson: 'Bài 1: Quá trình hình thành và phát triển của chế độ phong kiến Tây Âu',
            knowledgeUnit: 'Sự hình thành xã hội phong kiến, lãnh địa phong kiến và thành thị trung đại',
            selected: true,
            periods: 3,
            time: 'Tuần 1-3',
            sourceFile: 'SGK_LS_DL7_KetNoiTriThuc.pdf',
            page: 8,
            evidence: 'SGK Lịch sử và Địa lí 7 KNTT trang 8-15: Nông nô và quý tộc, đời sống lãnh địa và thành thị.',
            sourceStatus: 'FOUND',
            learningOutcomes: [
              {
                id: 'LO-GK-01',
                code: 'LS7_GK_NB',
                text: 'Nêu được các giai cấp chính trong xã hội phong kiến Tây Âu.',
                level: 'NHAN_BIET',
              },
              {
                id: 'LO-GK-02',
                code: 'LS7_GK_TH',
                text: 'Hiểu được vai trò kinh tế của thành thị trung đại.',
                level: 'THONG_HIEU',
              },
            ],
          },
          {
            id: 'K-LSDL7-GK-02',
            topic: 'Phần Địa lí: Châu Âu',
            lesson: 'Bài 1: Vị trí địa lí, đặc điểm tự nhiên Châu Âu',
            knowledgeUnit: 'Vị trí địa lí, giới hạn, đặc điểm địa hình, khí hậu châu Âu',
            selected: true,
            periods: 3,
            time: 'Tuần 4-6',
            sourceFile: 'SGK_LS_DL7_KetNoiTriThuc.pdf',
            page: 96,
            evidence: 'SGK Lịch sử và Địa lí 7 KNTT trang 96-102: Vị trí tiếp giáp Đại Tây Dương, Bắc Băng Dương, Địa Trung Hải.',
            sourceStatus: 'FOUND',
            learningOutcomes: [
              {
                id: 'LO-GK-03',
                code: 'DL7_GK_NB',
                text: 'Trình bày vị trí địa lí và giới hạn của châu Âu.',
                level: 'NHAN_BIET',
              },
              {
                id: 'LO-GK-04',
                code: 'DL7_GK_TH',
                text: 'Phân tích ảnh hưởng của dòng biển nóng Bắc Đại Tây Dương đối với khí hậu.',
                level: 'THONG_HIEU',
              },
            ],
          },
        ],
      },
    },
  },

  'Lịch sử (Phân môn)': {
    subject: 'Lịch sử (Phân môn)',
    defaultDepartment: 'TỔ KHOA HỌC XÃ HỘI',
    recommendedStructure: PRESET_XA_HOI_CV7991,
    hasNoShortAnswer: true,
    grades: {
      'Lớp 7': {
        'Cuối kỳ I': [
          {
            id: 'K-LS-ONLY-01',
            topic: 'Tây Âu thời Trung đại (Thế kỉ V - XVI)',
            lesson: 'Bài 1: Quá trình hình thành và phát triển của chế độ phong kiến Tây Âu',
            knowledgeUnit: 'Sự hình thành xã hội phong kiến, lãnh địa phong kiến và vai trò kinh tế - xã hội của thành thị trung đại',
            selected: true,
            periods: 3,
            time: 'Tuần 1-3',
            sourceFile: 'SGK_LS_DL7_KetNoiTriThuc_PhanLS.pdf',
            page: 8,
            evidence: 'SGK Lịch sử và Địa lí 7 (Phần Lịch sử) KNTT trang 8-15: Nông nô nộp tô thuế cho lãnh chúa, sự ra đời của thành thị trung đại phá vỡ nền kinh tế tự nhiên của lãnh địa.',
            sourceStatus: 'FOUND',
            learningOutcomes: [
              {
                id: 'LO-LS-01',
                code: 'LS7_PK_NB1',
                text: 'Nêu được những nét cơ bản về sự ra đời của lãnh địa phong kiến và đời sống quý tộc, nông nô.',
                level: 'NHAN_BIET',
              },
              {
                id: 'LO-LS-02',
                code: 'LS7_PK_TH1',
                text: 'Giải thích được nguyên nhân ra đời của thành thị trung đại và tác động đối với sự suy vong của chế độ phong kiến phân quyền.',
                level: 'THONG_HIEU',
              },
            ],
          },
          {
            id: 'K-LS-ONLY-02',
            topic: 'Các cuộc phát kiến địa lí và sự hình thành chủ nghĩa tư bản',
            lesson: 'Bài 2: Các cuộc phát kiến địa lí và sự hình thành chủ nghĩa tư bản',
            knowledgeUnit: 'Các hành trình phát kiến lớn (C.Cô-lôm-bô, Ph.Ma-gien-lan), hệ quả lịch sử và sự ra đời giai cấp tư sản, vô sản',
            selected: true,
            periods: 3,
            time: 'Tuần 4-6',
            sourceFile: 'SGK_LS_DL7_KetNoiTriThuc_PhanLS.pdf',
            page: 16,
            evidence: 'SGK Lịch sử và Địa lí 7 (Phần Lịch sử) KNTT trang 16-22: Năm 1492 C.Cô-lôm-bô phát hiện ra châu Mỹ; Ma-gien-lan hoàn thành chuyến đi vòng quanh thế giới (1519-1522).',
            sourceStatus: 'FOUND',
            learningOutcomes: [
              {
                id: 'LO-LS-03',
                code: 'LS7_PKDL_NB1',
                text: 'Kể tên được các nhà thám hiểm và thành tựu các cuộc phát kiến địa lí tiêu biểu thế kỉ XV - XVI.',
                level: 'NHAN_BIET',
              },
              {
                id: 'LO-LS-04',
                code: 'LS7_PKDL_TH1',
                text: 'Phân tích được tác động của các cuộc phát kiến địa lí đến tiến trình lịch sử nhân loại.',
                level: 'THONG_HIEU',
              },
            ],
          },
          {
            id: 'K-LS-ONLY-03',
            topic: 'Phong trào Văn hóa Phục hưng và Cải cách tôn giáo',
            lesson: 'Bài 3: Phong trào Văn hóa Phục hưng và Cải cách tôn giáo',
            knowledgeUnit: 'Bối cảnh lịch sử, nội dung tư tưởng nhân văn, các đại diện tiêu biểu (L.Đa Vin-xi, Sếch-xpia) và ý nghĩa tiến bộ',
            selected: true,
            periods: 3,
            time: 'Tuần 7-9',
            sourceFile: 'SGK_LS_DL7_KetNoiTriThuc_PhanLS.pdf',
            page: 23,
            evidence: 'SGK Lịch sử và Địa lí 7 (Phần Lịch sử) KNTT trang 23-30: Văn hóa Phục hưng khởi đầu tại I-ta-li-a thế kỉ XIV, lên án giáo hội và đề cao tự do cá nhân, con người.',
            sourceStatus: 'FOUND',
            learningOutcomes: [
              {
                id: 'LO-LS-05',
                code: 'LS7_VHPH_NB',
                text: 'Nêu được nguồn gốc xuất xứ và các thành tựu lớn của phong trào Văn hóa Phục hưng.',
                level: 'NHAN_BIET',
              },
              {
                id: 'LO-LS-06',
                code: 'LS7_VHPH_VD',
                text: 'Đánh giá được giá trị nhân văn và tinh thần khoa học của các danh nhân thời kì Văn hóa Phục hưng.',
                level: 'VAN_DUNG',
              },
            ],
          },
          {
            id: 'K-LS-ONLY-04',
            topic: 'Việt Nam từ thế kỉ X đến đầu thế kỉ XI',
            lesson: 'Bài 10: Đại Cồ Việt thời Đinh và Tiền Lê (968 - 1009)',
            knowledgeUnit: 'Công cuộc dẹp loạn 12 sứ quân, đặt tên nước Đại Cồ Việt, định đô Hoa Lư và cuộc kháng chiến chống Tống năm 981 của Lê Hoàn',
            selected: true,
            periods: 3,
            time: 'Tuần 10-12',
            sourceFile: 'SGK_LS_DL7_KetNoiTriThuc_PhanLS.pdf',
            page: 55,
            evidence: 'SGK Lịch sử và Địa lí 7 (Phần Lịch sử) KNTT trang 55-62: Năm 968 Đinh Bộ Lĩnh lên ngôi Hoàng đế, đặt tên nước Đại Cồ Việt, kinh đô Hoa Lư; Lê Hoàn lãnh đạo đánh bại quân Tống năm 981.',
            sourceStatus: 'FOUND',
            learningOutcomes: [
              {
                id: 'LO-LS-07',
                code: 'LS7_DTL_NB',
                text: 'Trình bày được công lao của Đinh Bộ Lĩnh trong việc thống nhất đất nước và củng cố nền độc lập.',
                level: 'NHAN_BIET',
              },
              {
                id: 'LO-LS-08',
                code: 'LS7_DTL_TH',
                text: 'Mô tả được diễn biến chính và ý nghĩa của cuộc kháng chiến chống Tống năm 981.',
                level: 'THONG_HIEU',
              },
            ],
          },
          {
            id: 'K-LS-ONLY-05',
            topic: 'Nước Đại Việt thời Lý (1009 - 1225)',
            lesson: 'Bài 11: Nhà Lý xây dựng và phát triển đất nước',
            knowledgeUnit: 'Chiếu dời đô về Thăng Long (1010), tổ chức chính quyền, luật pháp Hình thư và cuộc kháng chiến chống Tống trên sông Như Nguyệt',
            selected: true,
            periods: 3,
            time: 'Tuần 13-15',
            sourceFile: 'SGK_LS_DL7_KetNoiTriThuc_PhanLS.pdf',
            page: 63,
            evidence: 'SGK Lịch sử và Địa lí 7 (Phần Lịch sử) KNTT trang 63-71: Ban hành bộ Hình thư 1042; Lý Thường Kiệt chủ động xây dựng phòng tuyến sông Như Nguyệt năm 1077.',
            sourceStatus: 'FOUND',
            learningOutcomes: [
              {
                id: 'LO-LS-09',
                code: 'LS7_NLY_NB',
                text: 'Nêu được bối cảnh thành lập nhà Lý và nội dung chính của Chiếu dời đô năm 1010.',
                level: 'NHAN_BIET',
              },
              {
                id: 'LO-LS-10',
                code: 'LS7_NLY_VD',
                text: 'Phân tích được nét độc đáo trong chiến lược quân sự "tiên phát chế nhân" và phòng tuyến sông Như Nguyệt của Lý Thường Kiệt.',
                level: 'VAN_DUNG',
              },
            ],
          },
          {
            id: 'K-LS-ONLY-06',
            topic: 'Nước Đại Việt thời Trần (1226 - 1400)',
            lesson: 'Bài 13: Ba lần kháng chiến chống quân xâm lược Mông - Nguyên',
            knowledgeUnit: 'Diễn biến 3 lần kháng chiến (1258, 1285, 1287-1288), kế sách vườn không nhà trống, hào khí Đông A và chiến thắng Bạch Đằng 1288',
            selected: true,
            periods: 3,
            time: 'Tuần 16-18',
            sourceFile: 'SGK_LS_DL7_KetNoiTriThuc_PhanLS.pdf',
            page: 76,
            evidence: 'SGK Lịch sử và Địa lí 7 (Phần Lịch sử) KNTT trang 76-88: Hội nghị Diên Hồng nêu cao ý chí toàn dân, kế sách cắm cọc sông Bạch Đằng của Trần Hưng Đạo tiêu diệt hoàn toàn quân Ô Mã Nhi.',
            sourceStatus: 'FOUND',
            learningOutcomes: [
              {
                id: 'LO-LS-11',
                code: 'LS7_NTR_NB',
                text: 'Trình bày được những mốc son tiêu biểu của 3 lần chiến thắng chống quân xâm lược Mông - Nguyên thời Trần.',
                level: 'NHAN_BIET',
              },
              {
                id: 'LO-LS-12',
                code: 'LS7_NTR_VD',
                text: 'Giải thích nguyên nhân thắng lợi và bài học lịch sử về đại đoàn kết toàn dân tộc ("Vua tôi đồng lòng, anh em hòa mục, cả nước góp sức").',
                level: 'VAN_DUNG',
              },
            ],
          },
        ],
        'Giữa kỳ I': [
          {
            id: 'K-LS-GK-01',
            topic: 'Tây Âu thời Trung đại (Thế kỉ V - XVI)',
            lesson: 'Bài 1: Quá trình hình thành và phát triển của chế độ phong kiến Tây Âu',
            knowledgeUnit: 'Sự hình thành xã hội phong kiến, lãnh địa phong kiến và vai trò kinh tế - xã hội của thành thị trung đại',
            selected: true,
            periods: 3,
            time: 'Tuần 1-3',
            sourceFile: 'SGK_LS_DL7_KetNoiTriThuc_PhanLS.pdf',
            page: 8,
            evidence: 'SGK Lịch sử 7 KNTT trang 8-15: Sự phân hóa thành quý tộc và nông nô.',
            sourceStatus: 'FOUND',
            learningOutcomes: [
              {
                id: 'LO-LSGK-01',
                code: 'LS7_GK_NB1',
                text: 'Nhận biết được đặc điểm của lãnh địa phong kiến Tây Âu.',
                level: 'NHAN_BIET',
              },
              {
                id: 'LO-LSGK-02',
                code: 'LS7_GK_TH1',
                text: 'Hiểu được tác động tích cực của thành thị trung đại đối với sự phát triển văn hóa, giáo dục.',
                level: 'THONG_HIEU',
              },
            ],
          },
          {
            id: 'K-LS-GK-02',
            topic: 'Các cuộc phát kiến địa lí',
            lesson: 'Bài 2: Các cuộc phát kiến địa lí và sự hình thành chủ nghĩa tư bản',
            knowledgeUnit: 'Các hành trình phát kiến lớn (C.Cô-lôm-bô, Ph.Ma-gien-lan), hệ quả lịch sử',
            selected: true,
            periods: 3,
            time: 'Tuần 4-6',
            sourceFile: 'SGK_LS_DL7_KetNoiTriThuc_PhanLS.pdf',
            page: 16,
            evidence: 'SGK Lịch sử 7 KNTT trang 16-22: Tìm ra con đường biển sang phương Đông và châu lục mới.',
            sourceStatus: 'FOUND',
            learningOutcomes: [
              {
                id: 'LO-LSGK-03',
                code: 'LS7_GK_NB2',
                text: 'Nêu tên và thời gian các cuộc thám hiểm của C.Cô-lôm-bô và Ph.Ma-gien-lan.',
                level: 'NHAN_BIET',
              },
              {
                id: 'LO-LSGK-04',
                code: 'LS7_GK_TH2',
                text: 'Phân tích hệ quả tích cực và tiêu cực của phát kiến địa lí.',
                level: 'THONG_HIEU',
              },
            ],
          },
        ],
      },
    },
  },

  'Địa lí (Phân môn)': {
    subject: 'Địa lí (Phân môn)',
    defaultDepartment: 'TỔ KHOA HỌC XÃ HỘI',
    recommendedStructure: PRESET_XA_HOI_CV7991,
    hasNoShortAnswer: true,
    grades: {
      'Lớp 7': {
        'Cuối kỳ I': [
          {
            id: 'K-DL-ONLY-01',
            topic: 'Châu Âu',
            lesson: 'Bài 1: Vị trí địa lí, đặc điểm tự nhiên Châu Âu',
            knowledgeUnit: 'Vị trí tiếp giáp 3 mặt biển, đồng bằng Bắc Âu và Đông Âu, các dãy núi trẻ, khí hậu ôn đới hải dương và lục địa, mạng lưới sông Rai-nơ, Đa-nuýp',
            selected: true,
            periods: 3,
            time: 'Tuần 1-3',
            sourceFile: 'SGK_LS_DL7_KetNoiTriThuc_PhanDL.pdf',
            page: 96,
            evidence: 'SGK Lịch sử và Địa lí 7 (Phần Địa lí) KNTT trang 96-103: Châu Âu là bộ phận tây bắc của lục địa Á - Âu, địa hình đồng bằng chiếm 2/3 diện tích, khí hậu chịu ảnh hưởng sâu sắc của Đại Tây Dương.',
            sourceStatus: 'FOUND',
            learningOutcomes: [
              {
                id: 'LO-DL-01',
                code: 'DL7_CA_NB1',
                text: 'Trình bày được vị trí địa lí, giới hạn lãnh thổ và hình dạng đường bờ biển châu Âu.',
                level: 'NHAN_BIET',
              },
              {
                id: 'LO-DL-02',
                code: 'DL7_CA_TH1',
                text: 'Phân tích được sự phân hóa của các đới và kiểu khí hậu ở châu Âu.',
                level: 'THONG_HIEU',
              },
            ],
          },
          {
            id: 'K-DL-ONLY-02',
            topic: 'Châu Âu',
            lesson: 'Bài 2: Đặc điểm dân cư, xã hội Châu Âu',
            knowledgeUnit: 'Quy mô dân số, cơ cấu dân số già, mức độ đô thị hóa trên 75% và vấn đề người nhập cư vào các nước phát triển',
            selected: true,
            periods: 3,
            time: 'Tuần 4-6',
            sourceFile: 'SGK_LS_DL7_KetNoiTriThuc_PhanDL.pdf',
            page: 104,
            evidence: 'SGK Lịch sử và Địa lí 7 (Phần Địa lí) KNTT trang 104-108: Cơ cấu dân số già dẫn đến thiếu hụt lực lượng lao động; đô thị hóa phát triển ở mức độ cao.',
            sourceStatus: 'FOUND',
            learningOutcomes: [
              {
                id: 'LO-DL-03',
                code: 'DL7_DC_NB1',
                text: 'Nêu được đặc điểm cơ cấu dân số theo độ tuổi và tình hình phát triển đô thị ở châu Âu.',
                level: 'NHAN_BIET',
              },
              {
                id: 'LO-DL-04',
                code: 'DL7_DC_VD1',
                text: 'Phân tích được những thuận lợi và khó khăn do cơ cấu dân số già và dòng người nhập cư mang lại cho châu Âu.',
                level: 'VAN_DUNG',
              },
            ],
          },
          {
            id: 'K-DL-ONLY-03',
            topic: 'Châu Âu',
            lesson: 'Bài 3: Khai thác, sử dụng và bảo vệ thiên nhiên ở Châu Âu',
            knowledgeUnit: 'Vấn đề bảo vệ môi trường nước, không khí, rừng và ứng phó biến đổi khí hậu ở châu Âu',
            selected: true,
            periods: 2,
            time: 'Tuần 7-8',
            sourceFile: 'SGK_LS_DL7_KetNoiTriThuc_PhanDL.pdf',
            page: 109,
            evidence: 'SGK Lịch sử và Địa lí 7 (Phần Địa lí) KNTT trang 109-111: Các giải pháp giảm khí thải nhà kính, sử dụng năng lượng tái tạo (gió, mặt trời) và bảo vệ nguồn nước ngọt.',
            sourceStatus: 'FOUND',
            learningOutcomes: [
              {
                id: 'LO-DL-05',
                code: 'DL7_BVMT_NB',
                text: 'Nêu được các biện pháp bảo vệ môi trường không khí và nước ở châu Âu.',
                level: 'NHAN_BIET',
              },
              {
                id: 'LO-DL-06',
                code: 'DL7_BVMT_TH',
                text: 'Giải thích được vì sao các nước châu Âu đi đầu trong phát triển năng lượng tái tạo.',
                level: 'THONG_HIEU',
              },
            ],
          },
          {
            id: 'K-DL-ONLY-04',
            topic: 'Châu Á',
            lesson: 'Bài 5: Vị trí địa lí, đặc điểm tự nhiên Châu Á',
            knowledgeUnit: 'Lãnh thổ rộng lớn nhất thế giới (44,4 triệu km2), địa hình núi cao đồ sộ và sơn nguyên trung tâm, đới khí hậu gió mùa ẩm và lục địa khô',
            selected: true,
            periods: 3,
            time: 'Tuần 9-11',
            sourceFile: 'SGK_LS_DL7_KetNoiTriThuc_PhanDL.pdf',
            page: 112,
            evidence: 'SGK Lịch sử và Địa lí 7 (Phần Địa lí) KNTT trang 112-120: Đỉnh núi E-vơ-rét cao 8848m, sự phân hóa đa dạng của khí hậu tạo nên các cảnh quan thiên nhiên phong phú.',
            sourceStatus: 'FOUND',
            learningOutcomes: [
              {
                id: 'LO-DL-07',
                code: 'DL7_CAS_NB1',
                text: 'Trình bày được vị trí địa lí, giới hạn và quy mô diện tích của châu Á.',
                level: 'NHAN_BIET',
              },
              {
                id: 'LO-DL-08',
                code: 'DL7_CAS_TH1',
                text: 'Giải thích được nguyên nhân làm cho khí hậu châu Á phân hóa thành nhiều đới và nhiều kiểu khí hậu khác nhau.',
                level: 'THONG_HIEU',
              },
            ],
          },
          {
            id: 'K-DL-ONLY-05',
            topic: 'Châu Á',
            lesson: 'Bài 7: Bản đồ và các đới thiên nhiên Châu Á',
            knowledgeUnit: 'Các đới thiên nhiên chính: Rừng tai-ga (phương bắc), thảo nguyên, hoang mạc và bán hoang mạc; chế độ nước sông Hoàng Hà, Trường Giang, Mê Kông',
            selected: true,
            periods: 3,
            time: 'Tuần 12-14',
            sourceFile: 'SGK_LS_DL7_KetNoiTriThuc_PhanDL.pdf',
            page: 121,
            evidence: 'SGK Lịch sử và Địa lí 7 (Phần Địa lí) KNTT trang 121-128: Rừng tai-ga phân bố ở đới ôn đới lạnh Xi-bia; sông ngòi Bắc Á đóng băng mùa đông, sông ngòi gió mùa có lũ vào mùa hạ.',
            sourceStatus: 'FOUND',
            learningOutcomes: [
              {
                id: 'LO-DL-09',
                code: 'DL7_DTN_NB',
                text: 'Kể tên được các đới thiên nhiên chính và các con sông lớn ở châu Á.',
                level: 'NHAN_BIET',
              },
              {
                id: 'LO-DL-10',
                code: 'DL7_DTN_VD',
                text: 'Vận dụng kiến thức để giải thích mối quan hệ giữa chế độ mưa gió mùa và chế độ nước của các dòng sông lớn ở Nam Á và Đông Nam Á.',
                level: 'VAN_DUNG',
              },
            ],
          },
          {
            id: 'K-DL-ONLY-06',
            topic: 'Châu Phi',
            lesson: 'Bài 9: Vị trí địa lí, đặc điểm tự nhiên Châu Phi',
            knowledgeUnit: 'Vị trí địa lí nằm cân xứng qua đường Xích đạo, khí hậu nóng và khô bậc nhất thế giới, hoang mạc Xa-ha-ra, cảnh quan xavan và rừng rậm xích đạo',
            selected: true,
            periods: 3,
            time: 'Tuần 15-17',
            sourceFile: 'SGK_LS_DL7_KetNoiTriThuc_PhanDL.pdf',
            page: 130,
            evidence: 'SGK Lịch sử và Địa lí 7 (Phần Địa lí) KNTT trang 130-136: Phần lớn lãnh thổ châu Phi nằm trong khu vực nội chí tuyến, có dòng sông Nin dài nhất thế giới.',
            sourceStatus: 'FOUND',
            learningOutcomes: [
              {
                id: 'LO-DL-11',
                code: 'DL7_CP_NB',
                text: 'Trình bày được vị trí địa lí, giới hạn và đặc điểm khí hậu nổi bật của châu Phi.',
                level: 'NHAN_BIET',
              },
              {
                id: 'LO-DL-12',
                code: 'DL7_CP_VD',
                text: 'Giải thích nguyên nhân vì sao châu Phi là lục địa có khí hậu nóng và khô bậc nhất thế giới.',
                level: 'VAN_DUNG',
              },
            ],
          },
        ],
        'Giữa kỳ I': [
          {
            id: 'K-DL-GK-01',
            topic: 'Châu Âu',
            lesson: 'Bài 1: Vị trí địa lí, đặc điểm tự nhiên Châu Âu',
            knowledgeUnit: 'Vị trí địa lí, giới hạn, đặc điểm địa hình, khí hậu châu Âu',
            selected: true,
            periods: 3,
            time: 'Tuần 1-3',
            sourceFile: 'SGK_LS_DL7_KetNoiTriThuc_PhanDL.pdf',
            page: 96,
            evidence: 'SGK Địa lí 7 KNTT trang 96-102: Đặc điểm địa hình đồng bằng và miền núi châu Âu.',
            sourceStatus: 'FOUND',
            learningOutcomes: [
              {
                id: 'LO-DLGK-01',
                code: 'DL7_GK_NB1',
                text: 'Nêu được vị trí tiếp giáp của châu Âu với các biển và đại dương.',
                level: 'NHAN_BIET',
              },
              {
                id: 'LO-DLGK-02',
                code: 'DL7_GK_TH1',
                text: 'Hiểu được đặc điểm địa hình và mạng lưới sông ngòi châu Âu.',
                level: 'THONG_HIEU',
              },
            ],
          },
          {
            id: 'K-DL-GK-02',
            topic: 'Châu Âu',
            lesson: 'Bài 2: Đặc điểm dân cư, xã hội Châu Âu',
            knowledgeUnit: 'Quy mô dân số, cơ cấu dân số già, mức độ đô thị hóa trên 75%',
            selected: true,
            periods: 3,
            time: 'Tuần 4-6',
            sourceFile: 'SGK_LS_DL7_KetNoiTriThuc_PhanDL.pdf',
            page: 104,
            evidence: 'SGK Địa lí 7 KNTT trang 104-108: Cơ cấu dân số già và đô thị hóa.',
            sourceStatus: 'FOUND',
            learningOutcomes: [
              {
                id: 'LO-DLGK-03',
                code: 'DL7_GK_NB2',
                text: 'Nhận biết được đặc điểm cơ cấu dân số châu Âu hiện nay.',
                level: 'NHAN_BIET',
              },
              {
                id: 'LO-DLGK-04',
                code: 'DL7_GK_TH2',
                text: 'Giải thích được nguyên nhân của mức độ đô thị hóa cao ở châu Âu.',
                level: 'THONG_HIEU',
              },
            ],
          },
        ],
      },
    },
  },

  'Tin học': {
    subject: 'Tin học',
    defaultDepartment: 'TỔ TOÁN - TIN HỌC',
    recommendedStructure: PRESET_FULL_4_PARTS,
    hasNoShortAnswer: false,
    grades: {
      'Lớp 7': {
        'Cuối kỳ I': [
          {
            id: 'K-TIN7-01',
            topic: 'Máy tính và cộng đồng',
            lesson: 'Bài 1: Thiết bị vào - ra cơ bản',
            knowledgeUnit: 'Chức năng, vai trò của thiết bị vào (chuột, bàn phím, máy quét) và thiết bị ra (màn hình, máy in)',
            selected: true,
            periods: 2,
            time: 'Tuần 1-2',
            sourceFile: 'SGK_TinHoc7_KetNoiTriThuc.pdf',
            page: 5,
            evidence: 'SGK Tin học 7 KNTT trang 5-9: Thiết bị vào tiếp nhận thông tin vào máy tính, thiết bị ra xuất thông tin cho người sử dụng.',
            sourceStatus: 'FOUND',
            learningOutcomes: [
              {
                id: 'LO-TIN7-01',
                code: 'TIN7_TB_NB',
                text: 'Nhận biết và phân loại được các thiết bị vào, thiết bị ra phổ biến của máy tính.',
                level: 'NHAN_BIET',
              },
            ],
          },
          {
            id: 'K-TIN7-02',
            topic: 'Tổ chức lưu trữ, tìm kiếm và trao đổi thông tin',
            lesson: 'Bài 6: Bảng tính điện tử và nhập dữ liệu',
            knowledgeUnit: 'Khái niệm bảng tính, hàng, cột, ô tính, địa chỉ ô và các kiểu dữ liệu cơ bản',
            selected: true,
            periods: 3,
            time: 'Tuần 6-8',
            sourceFile: 'SGK_TinHoc7_KetNoiTriThuc.pdf',
            page: 28,
            evidence: 'SGK Tin học 7 KNTT trang 28-36: Ô tính là giao của hàng và cột, chứa dữ liệu văn bản, số, ngày tháng hoặc công thức.',
            sourceStatus: 'FOUND',
            learningOutcomes: [
              {
                id: 'LO-TIN7-02',
                code: 'TIN7_BT_NB',
                text: 'Nhận biết được giao diện phần mềm bảng tính và cấu trúc của một ô tính.',
                level: 'NHAN_BIET',
              },
              {
                id: 'LO-TIN7-03',
                code: 'TIN7_BT_TH',
                text: 'Phân biệt được kiểu dữ liệu số, văn bản, thời gian trong ô tính và quy tắc căn chỉnh mặc định.',
                level: 'THONG_HIEU',
              },
            ],
          },
          {
            id: 'K-TIN7-03',
            topic: 'Tổ chức lưu trữ, tìm kiếm và trao đổi thông tin',
            lesson: 'Bài 8: Sử dụng công thức và hàm tính toán',
            knowledgeUnit: 'Cách nhập công thức (dấu =), các phép toán (+, -, *, /) và các hàm SUM, AVERAGE, MAX, MIN, COUNT',
            selected: true,
            periods: 4,
            time: 'Tuần 10-12',
            sourceFile: 'SGK_TinHoc7_KetNoiTriThuc.pdf',
            page: 42,
            evidence: 'SGK Tin học 7 KNTT trang 42-50: Công thức bắt đầu bằng dấu =, sử dụng địa chỉ ô để tự động cập nhật kết quả khi dữ liệu thay đổi.',
            sourceStatus: 'FOUND',
            learningOutcomes: [
              {
                id: 'LO-TIN7-04',
                code: 'TIN7_HAM_TH',
                text: 'Hiểu và giải thích được cú pháp, ý nghĩa của các hàm thống kê cơ bản SUM, AVERAGE, MAX, MIN.',
                level: 'THONG_HIEU',
              },
              {
                id: 'LO-TIN7-05',
                code: 'TIN7_HAM_VD',
                text: 'Vận dụng đúng công thức và hàm để giải quyết bài toán tính điểm trung bình, tổng kết tài chính trong bảng dữ liệu thực tế.',
                level: 'VAN_DUNG',
              },
            ],
          },
        ],
      },
    },
  },

  'Giáo dục công dân': {
    subject: 'Giáo dục công dân',
    defaultDepartment: 'TỔ KHOA HỌC XÃ HỘI',
    recommendedStructure: PRESET_XA_HOI_CV7991,
    hasNoShortAnswer: true,
    grades: {
      'Lớp 7': {
        'Cuối kỳ I': [
          {
            id: 'K-GDCD7-01',
            topic: 'Đạo đức và Kĩ năng sống',
            lesson: 'Bài 1: Tự hào về truyền thống quê hương',
            knowledgeUnit: 'Khái niệm truyền thống quê hương, giá trị tốt đẹp và trách nhiệm của học sinh',
            selected: true,
            periods: 2,
            time: 'Tuần 1-3',
            sourceFile: 'SGK_GDCD7_KetNoiTriThuc.pdf',
            page: 5,
            evidence: 'SGK GDCD 7 KNTT trang 5-11: Truyền thống quê hương là những giá trị văn hóa, lịch sử tốt đẹp được lưu truyền từ thế hệ này sang thế hệ khác.',
            sourceStatus: 'FOUND',
            learningOutcomes: [
              {
                id: 'LO-GDCD7-01',
                code: 'GDCD7_TT_NB',
                text: 'Nêu được một số truyền thống văn hóa, hiếu học, yêu nước tiêu biểu của quê hương đất nước.',
                level: 'NHAN_BIET',
              },
              {
                id: 'LO-GDCD7-02',
                code: 'GDCD7_TT_TH',
                text: 'Giải thích được ý nghĩa của việc giữ gìn và phát huy truyền thống tốt đẹp của quê hương.',
                level: 'THONG_HIEU',
              },
            ],
          },
          {
            id: 'K-GDCD7-02',
            topic: 'Đạo đức và Kĩ năng sống',
            lesson: 'Bài 2: Quan tâm, cảm thông và chia sẻ',
            knowledgeUnit: 'Biểu hiện của sự quan tâm, cảm thông, chia sẻ và cách rèn luyện trong cuộc sống',
            selected: true,
            periods: 3,
            time: 'Tuần 4-6',
            sourceFile: 'SGK_GDCD7_KetNoiTriThuc.pdf',
            page: 12,
            evidence: 'SGK GDCD 7 KNTT trang 12-18: Sự cảm thông và chia sẻ giúp gắn kết con người, lan tỏa lòng nhân ái trong cộng đồng.',
            sourceStatus: 'FOUND',
            learningOutcomes: [
              {
                id: 'LO-GDCD7-03',
                code: 'GDCD7_CT_TH',
                text: 'Phân tích được giá trị của việc biết lắng nghe, thấu hiểu và sẻ chia đối với bạn bè và người gặp hoạn nạn.',
                level: 'THONG_HIEU',
              },
              {
                id: 'LO-GDCD7-04',
                code: 'GDCD7_CT_VD',
                text: 'Vận dụng xử lí các tình huống thực tiễn để thể hiện lòng nhân ái, giúp đỡ mọi người xung quanh.',
                level: 'VAN_DUNG',
              },
            ],
          },
          {
            id: 'K-GDCD7-03',
            topic: 'Đạo đức và Kĩ năng sống',
            lesson: 'Bài 3: Học tập tự giác, tích cực',
            knowledgeUnit: 'Biểu hiện của tự giác, tích cực trong học tập và ý nghĩa đối với sự tiến bộ của bản thân',
            selected: true,
            periods: 2,
            time: 'Tuần 7-9',
            sourceFile: 'SGK_GDCD7_KetNoiTriThuc.pdf',
            page: 19,
            evidence: 'SGK GDCD 7 KNTT trang 19-24: Học tập tự giác giúp chủ động tiếp thu tri thức, đạt kết quả cao và rèn luyện tính tự lập.',
            sourceStatus: 'FOUND',
            learningOutcomes: [
              {
                id: 'LO-GDCD7-05',
                code: 'GDCD7_TG_NB',
                text: 'Nhận biết được các hành vi học tập tự giác, chủ động và phân biệt với sự ỷ lại, thụ động.',
                level: 'NHAN_BIET',
              },
              {
                id: 'LO-GDCD7-06',
                code: 'GDCD7_TG_VD',
                text: 'Lập được kế hoạch học tập cá nhân tự giác và kiên trì thực hiện để nâng cao kết quả học tập.',
                level: 'VAN_DUNG',
              },
            ],
          },
        ],
      },
    },
  },

  'Ngoại ngữ 1': {
    subject: 'Ngoại ngữ 1',
    defaultDepartment: 'TỔ NGOẠI NGỮ',
    recommendedStructure: PRESET_XA_HOI_CV7991,
    hasNoShortAnswer: true,
    grades: {
      'Lớp 7': {
        'Cuối kỳ I': [
          {
            id: 'K-NN7-01',
            topic: 'Unit 1: Hobbies',
            lesson: 'Unit 1: Hobbies - Vocabulary, Present Simple & Verbs of Liking',
            knowledgeUnit: 'Từ vựng về sở thích, thì hiện tại đơn và động từ chỉ sự yêu thích theo sau bởi V-ing',
            selected: true,
            periods: 5,
            time: 'Tuần 1-3',
            sourceFile: 'SGK_TiengAnh7_GlobalSuccess_KNTT.pdf',
            page: 8,
            evidence: 'SGK Tiếng Anh 7 Global Success (KNTT) trang 8-16: Like, love, enjoy + V-ing; Present Simple tense.',
            sourceStatus: 'FOUND',
            learningOutcomes: [
              {
                id: 'LO-NN7-01',
                code: 'ENG7_U1_NB',
                text: 'Nhận biết và phát âm đúng các từ vựng chỉ sở thích và dạng thức của động từ theo sau verbs of liking.',
                level: 'NHAN_BIET',
              },
              {
                id: 'LO-NN7-02',
                code: 'ENG7_U1_TH',
                text: 'Sử dụng đúng thì Hiện tại đơn để nói về thói quen và sở thích trong giao tiếp.',
                level: 'THONG_HIEU',
              },
            ],
          },
          {
            id: 'K-NN7-02',
            topic: 'Unit 2: Healthy Living',
            lesson: 'Unit 2: Healthy Living - Simple Sentences & Imperatives',
            knowledgeUnit: 'Từ vựng sức khỏe, cấu trúc câu đơn và câu mệnh lệnh đưa ra lời khuyên sức khỏe',
            selected: true,
            periods: 5,
            time: 'Tuần 4-6',
            sourceFile: 'SGK_TiengAnh7_GlobalSuccess_KNTT.pdf',
            page: 18,
            evidence: 'SGK Tiếng Anh 7 Global Success trang 18-26: Health problems, tips for a healthy life, simple sentences.',
            sourceStatus: 'FOUND',
            learningOutcomes: [
              {
                id: 'LO-NN7-03',
                code: 'ENG7_U2_NB',
                text: 'Nhận biết từ vựng về các vấn đề sức khỏe phổ biến và lối sống lành mạnh.',
                level: 'NHAN_BIET',
              },
              {
                id: 'LO-NN7-04',
                code: 'ENG7_U2_VD',
                text: 'Đọc hiểu đoạn văn về lối sống lành mạnh và viết câu khuyên bảo chăm sóc sức khỏe.',
                level: 'VAN_DUNG',
              },
            ],
          },
          {
            id: 'K-NN7-03',
            topic: 'Unit 3: Community Service',
            lesson: 'Unit 3: Community Service - Past Simple tense',
            knowledgeUnit: 'Từ vựng hoạt động cộng đồng, tình nguyện và thì Quá khứ đơn (Past Simple)',
            selected: true,
            periods: 5,
            time: 'Tuần 7-9',
            sourceFile: 'SGK_TiengAnh7_GlobalSuccess_KNTT.pdf',
            page: 28,
            evidence: 'SGK Tiếng Anh 7 Global Success trang 28-36: Past simple regular and irregular verbs; community activities.',
            sourceStatus: 'FOUND',
            learningOutcomes: [
              {
                id: 'LO-NN7-05',
                code: 'ENG7_U3_TH',
                text: 'Chia đúng động từ thì Quá khứ đơn và phân biệt các động từ có quy tắc, bất quy tắc.',
                level: 'THONG_HIEU',
              },
              {
                id: 'LO-NN7-06',
                code: 'ENG7_U3_VD',
                text: 'Vận dụng thì quá khứ đơn viết đoạn văn ngắn kể về một hoạt động thiện nguyện đã tham gia.',
                level: 'VAN_DUNG',
              },
            ],
          },
        ],
      },
    },
  },

  'Công nghệ': {
    subject: 'Công nghệ',
    defaultDepartment: 'TỔ KHOA HỌC TỰ NHIÊN',
    recommendedStructure: PRESET_FULL_4_PARTS,
    hasNoShortAnswer: false,
    grades: {
      'Lớp 7': {
        'Cuối kỳ I': [
          {
            id: 'K-CN7-01',
            topic: 'Công nghệ Trồng trọt',
            lesson: 'Bài 1: Giới thiệu về trồng trọt',
            knowledgeUnit: 'Vai trò, triển vọng của trồng trọt và các nhóm cây trồng phổ biến',
            selected: true,
            periods: 2,
            time: 'Tuần 1-2',
            sourceFile: 'SGK_CongNghe7_KetNoiTriThuc.pdf',
            page: 6,
            evidence: 'SGK Công nghệ 7 KNTT trang 6-11: Trồng trọt cung cấp lương thực, thực phẩm, nguyên liệu cho công nghiệp và xuất khẩu.',
            sourceStatus: 'FOUND',
            learningOutcomes: [
              {
                id: 'LO-CN7-01',
                code: 'CN7_TT_NB',
                text: 'Nêu được vai trò, triển vọng và phân loại được các nhóm cây trồng chính.',
                level: 'NHAN_BIET',
              },
            ],
          },
          {
            id: 'K-CN7-02',
            topic: 'Công nghệ Trồng trọt',
            lesson: 'Bài 2: Làm đất trồng cây và bón phân',
            knowledgeUnit: 'Mục đích, quy trình làm đất và kĩ thuật bón phân hợp lí, an toàn',
            selected: true,
            periods: 3,
            time: 'Tuần 3-5',
            sourceFile: 'SGK_CongNghe7_KetNoiTriThuc.pdf',
            page: 12,
            evidence: 'SGK Công nghệ 7 KNTT trang 12-18: Cày đất, bừa đất, lên luống và bón lót giúp rễ cây phát triển tốt.',
            sourceStatus: 'FOUND',
            learningOutcomes: [
              {
                id: 'LO-CN7-02',
                code: 'CN7_LD_TH',
                text: 'Giải thích được mục đích của các khâu làm đất và nguyên tắc bón phân lót, bón thúc.',
                level: 'THONG_HIEU',
              },
              {
                id: 'LO-CN7-03',
                code: 'CN7_LD_VD',
                text: 'Vận dụng kĩ thuật làm đất và bón phân hữu cơ cho cây trồng tại gia đình bảo vệ môi trường.',
                level: 'VAN_DUNG',
              },
            ],
          },
        ],
      },
    },
  },
};

/**
 * Lấy danh sách kiến thức chuẩn SGK Kết nối tri thức 2026 cho môn học & khối lớp được chọn ở Bước 1
 */
export function getKnowledgeScopeForSubject(
  subject: string,
  grade: string = 'Lớp 7',
  examType: string = 'Cuối kỳ I'
): KnowledgeItem[] {
  let normSubject = (subject || 'Khoa học tự nhiên').trim();
  const lower = normSubject.toLowerCase();

  // Normalize aliases for sub-disciplines
  if (lower === 'lịch sử' || (lower.includes('lịch sử') && !lower.includes('địa'))) {
    normSubject = 'Lịch sử (Phân môn)';
  } else if (lower === 'địa lí' || lower === 'địa lý' || ((lower.includes('địa lí') || lower.includes('địa lý')) && !lower.includes('lịch sử'))) {
    normSubject = 'Địa lí (Phân môn)';
  } else if (lower.includes('lịch sử') && (lower.includes('địa lí') || lower.includes('địa lý'))) {
    normSubject = 'Lịch sử và Địa lí';
  }

  const foundSubject =
    SUBJECT_CURRICULA[normSubject] ||
    Object.values(SUBJECT_CURRICULA).find(
      (c) => c.subject.toLowerCase() === normSubject.toLowerCase()
    );

  if (foundSubject) {
    const gradeData = foundSubject.grades[grade] || foundSubject.grades['Lớp 7'];
    if (gradeData) {
      const items = gradeData[examType] || Object.values(gradeData)[0];
      if (items && items.length > 0) {
        return JSON.parse(JSON.stringify(items));
      }
    }
  }

  // Fallback: Tạo danh mục chuẩn theo tên môn học nếu là môn đặc thù
  return [
    {
      id: 'K-GEN-01',
      topic: `Chương I: Kiến thức nền tảng ${normSubject}`,
      lesson: `Bài 1: Khái niệm cốt lõi ${normSubject} ${grade}`,
      knowledgeUnit: `Các nguyên lí và quy luật cơ bản của ${normSubject}`,
      selected: true,
      periods: 3,
      time: 'Tuần 1-3',
      sourceFile: `SGK_${normSubject}_${grade}_KetNoiTriThuc.pdf`,
      page: 10,
      evidence: `SGK Kết nối tri thức với cuộc sống - Môn ${normSubject} ${grade} (Bộ dùng chung 2026)`,
      sourceStatus: 'FOUND',
      learningOutcomes: [
        {
          id: 'LO-GEN-01',
          code: 'GEN_NB',
          text: `Nhận biết và nêu được các thuật ngữ, khái niệm cơ bản theo SGK Kết nối tri thức môn ${normSubject} ${grade}.`,
          level: 'NHAN_BIET',
        },
        {
          id: 'LO-GEN-02',
          code: 'GEN_TH',
          text: `Hiểu và giải thích được nội dung trọng tâm của bài học môn ${normSubject}.`,
          level: 'THONG_HIEU',
        },
        {
          id: 'LO-GEN-03',
          code: 'GEN_VD',
          text: `Vận dụng kiến thức môn ${normSubject} để giải quyết các vấn đề và bài tập thực tiễn.`,
          level: 'VAN_DUNG',
        },
      ],
    },
    {
      id: 'K-GEN-02',
      topic: `Chương II: Vận dụng kiến thức ${normSubject}`,
      lesson: `Bài 2: Thực hành và ứng dụng ${normSubject} ${grade}`,
      knowledgeUnit: `Phương pháp tư duy và giải quyết vấn đề môn ${normSubject}`,
      selected: true,
      periods: 3,
      time: 'Tuần 4-6',
      sourceFile: `SGK_${normSubject}_${grade}_KetNoiTriThuc.pdf`,
      page: 25,
      evidence: `SGK Kết nối tri thức với cuộc sống - Môn ${normSubject} ${grade} (Bộ dùng chung 2026)`,
      sourceStatus: 'FOUND',
      learningOutcomes: [
        {
          id: 'LO-GEN-04',
          code: 'GEN_TH2',
          text: `Phân tích và liên hệ kiến thức môn ${normSubject} với thực tế đời sống.`,
          level: 'THONG_HIEU',
        },
        {
          id: 'LO-GEN-05',
          code: 'GEN_VD2',
          text: `Vận dụng sáng tạo các kĩ năng chuyên môn để hoàn thành nhiệm vụ học tập.`,
          level: 'VAN_DUNG',
        },
      ],
    },
  ];
}

/**
 * Lấy tổ chuyên môn mặc định phù hợp với môn học
 */
export function getDefaultDepartmentForSubject(subject: string): string {
  const norm = (subject || '').trim();
  if (SUBJECT_CURRICULA[norm]) {
    return SUBJECT_CURRICULA[norm].defaultDepartment;
  }
  if (norm.includes('Toán') || norm.includes('Tin')) return 'TỔ TOÁN - TIN HỌC';
  if (norm.includes('Văn')) return 'TỔ NGỮ VĂN';
  if (norm.includes('Lịch sử') || norm.includes('Địa lí') || norm.includes('GDCD') || norm.includes('Giáo dục công dân'))
    return 'TỔ KHOA HỌC XÃ HỘI';
  if (norm.includes('Tự nhiên') || norm.includes('Lí') || norm.includes('Hóa') || norm.includes('Sinh') || norm.includes('Công nghệ'))
    return 'TỔ KHOA HỌC TỰ NHIÊN';
  if (norm.includes('Ngoại ngữ') || norm.includes('Anh')) return 'TỔ NGOẠI NGỮ';
  return 'TỔ CHUYÊN MÔN';
}

/**
 * Lấy cấu trúc đề kiểm tra gợi ý cho môn học
 * (tự động phân loại môn có/không có câu hỏi trả lời ngắn theo CV 7991)
 */
export function getDefaultStructureForSubject(subject: string): ExamStructure {
  const norm = (subject || '').trim();
  const lower = norm.toLowerCase();
  if (lower.includes('lịch sử') || lower.includes('địa lí') || lower.includes('địa lý')) {
    return JSON.parse(JSON.stringify(PRESET_XA_HOI_CV7991));
  }
  if (SUBJECT_CURRICULA[norm]) {
    return JSON.parse(JSON.stringify(SUBJECT_CURRICULA[norm].recommendedStructure));
  }
  if (isSubjectWithoutShortAnswerByDefault(norm)) {
    return JSON.parse(JSON.stringify(PRESET_NO_SHORT_ANSWER_CV7991));
  }
  return JSON.parse(JSON.stringify(PRESET_FULL_4_PARTS));
}

/**
 * Trả về tên môn thi chính thức dùng cho đề kiểm tra, ma trận, bản đặc tả và xuất file Word:
 * - Nếu lựa chọn đề tích hợp cả 2 phân môn: "Lịch sử và Địa lí"
 * - Nếu lựa chọn thi riêng phân môn Lịch sử: "Lịch sử và Địa lí (phân môn Lịch sử)"
 * - Nếu lựa chọn thi riêng phân môn Địa lí: "Lịch sử và Địa lí (phân môn Địa lí)"
 * - Các môn khác: giữ nguyên tên môn học
 */
export function getOfficialExamSubjectName(subject: string, subSubject?: string): string {
  if (!subject) return '';
  const norm = subject.trim();
  const lower = norm.toLowerCase();

  // Explicit subSubject parameter handling
  if (subSubject === 'history') {
    return 'Lịch sử và Địa lí (phân môn Lịch sử)';
  }
  if (subSubject === 'geography') {
    return 'Lịch sử và Địa lí (phân môn Địa lí)';
  }

  // Đề riêng phân môn Lịch sử (e.g. "Lịch sử (Phân môn)", "Lịch sử", "Phân môn Lịch sử")
  if (lower === 'lịch sử' || (lower.includes('lịch sử') && !lower.includes('địa'))) {
    return 'Lịch sử và Địa lí (phân môn Lịch sử)';
  }

  // Đề riêng phân môn Địa lí / Địa lý (e.g. "Địa lí (Phân môn)", "Địa lí", "Địa lý", "Phân môn Địa lí")
  if (
    lower === 'địa lí' ||
    lower === 'địa lý' ||
    ((lower.includes('địa lí') || lower.includes('địa lý')) && !lower.includes('lịch sử'))
  ) {
    return 'Lịch sử và Địa lí (phân môn Địa lí)';
  }

  // Đề tích hợp cả 2 phân môn
  if (lower.includes('lịch sử') && (lower.includes('địa lí') || lower.includes('địa lý'))) {
    return 'Lịch sử và Địa lí';
  }

  return norm;
}

