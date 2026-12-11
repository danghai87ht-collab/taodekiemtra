import { DocumentType, DocumentCategory, UploadedDocument } from '../types/exam';

export function getCategoryFromType(type: DocumentType): DocumentCategory {
  switch (type) {
    case 'PL1':
      return 'APPENDIX_1';
    case 'PL3':
      return 'APPENDIX_3';
    case 'SGK':
      return 'TEXTBOOK';
    default:
      return 'TEXTBOOK';
  }
}

// Convert browser File to base64
export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const result = reader.result as string;
      const base64 = result.split(',')[1] || result;
      resolve(base64);
    };
    reader.onerror = (error) => reject(error);
  });
}

// Extract text from file (DOCX, PDF, TXT) with robust error fallbacks
export async function parseUploadedFile(file: File, type: DocumentType): Promise<UploadedDocument> {
  const category = getCategoryFromType(type);

  const baseDoc: UploadedDocument = {
    id: 'doc_' + Math.random().toString(36).substring(2, 9),
    name: file.name,
    size: file.size,
    type,
    category,
    status: 'PROCESSING',
    uploadDate: new Date().toLocaleDateString('vi-VN'),
  };

  // Rule 1: Check legacy .doc file format
  if (file.name.toLowerCase().endsWith('.doc') && !file.name.toLowerCase().endsWith('.docx')) {
    return {
      ...baseDoc,
      status: 'ERROR',
      errorMessage: 'Định dạng .doc cũ chưa được hỗ trợ đầy đủ. Vui lòng lưu tài liệu thành .docx hoặc PDF.',
    };
  }

  try {
    const base64Data = await fileToBase64(file);

    // Rule 2: Word DOCX parsing
    if (
      file.name.toLowerCase().endsWith('.docx') ||
      file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ) {
      const res = await fetch('/api/parse-document', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          base64Data,
          fileName: file.name,
          mimeType: file.type,
        }),
      });

      if (!res.ok) {
        throw new Error('Máy chủ không thể giải mã tệp Word .docx.');
      }
      const data = await res.json();
      if (!data.text || data.text.trim().length === 0) {
        return {
          ...baseDoc,
          status: 'ERROR',
          errorMessage: 'Tài liệu Word không có văn bản hoặc chỉ chứa hình ảnh chèn.',
        };
      }

      return {
        ...baseDoc,
        status: 'PROCESSED',
        content: data.text,
        fullText: data.text,
        contentSnippet: data.text.slice(0, 300) + '...',
      };
    }

    // Rule 3: PDF parsing
    if (file.name.toLowerCase().endsWith('.pdf') || file.type === 'application/pdf') {
      try {
        const pdfjs = await import('pdfjs-dist');
        const loadingTask = pdfjs.getDocument({ data: atob(base64Data) });
        const pdf = await loadingTask.promise;
        let fullText = '';
        const numPagesToRead = Math.min(pdf.numPages, 50); // read up to 50 pages

        for (let i = 1; i <= numPagesToRead; i++) {
          const page = await pdf.getPage(i);
          const textContent = await page.getTextContent();
          const pageText = textContent.items
            .map((item: any) => item.str || '')
            .join(' ');
          if (pageText.trim().length > 0) {
            fullText += ` [Trang ${i}] ` + pageText + '\n';
          }
        }

        // Check if PDF has no text (scan)
        if (!fullText || fullText.trim().length < 40) {
          return {
            ...baseDoc,
            status: 'ERROR',
            errorMessage: 'Không trích xuất được văn bản từ tài liệu. PDF có thể là bản scan.',
          };
        }

        return {
          ...baseDoc,
          status: 'PROCESSED',
          content: fullText,
          fullText: fullText,
          contentSnippet: fullText.slice(0, 300) + '...',
        };
      } catch (pdfErr: any) {
        console.warn('Lỗi đọc PDF:', pdfErr);
        return {
          ...baseDoc,
          status: 'ERROR',
          errorMessage: 'Không trích xuất được văn bản từ tài liệu. PDF có thể là bản scan.',
        };
      }
    }

    // Rule 4: Plain text files
    const text = await file.text();
    if (!text || text.trim().length === 0) {
      return {
        ...baseDoc,
        status: 'ERROR',
        errorMessage: 'Tập tin văn bản rỗng.',
      };
    }

    return {
      ...baseDoc,
      status: 'PROCESSED',
      content: text,
      fullText: text,
      contentSnippet: text.slice(0, 300) + '...',
    };
  } catch (error: any) {
    return {
      ...baseDoc,
      status: 'ERROR',
      errorMessage: error.message || 'Lỗi đọc tệp.',
    };
  }
}
