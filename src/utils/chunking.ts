import { DocumentCategory, DocumentChunk } from '../types/exam';

/**
 * Splits document text into structured chunks preserving page numbers and file source.
 */
export function splitIntoChunks(
  text: string,
  fileName: string,
  category: DocumentCategory,
  targetChunkSize = 1000
): DocumentChunk[] {
  if (!text || text.trim().length === 0) return [];

  const chunks: DocumentChunk[] = [];
  // Split by page markers if available, e.g. [Trang 15] or [Page 15]
  const pageRegex = /\[(?:Trang|Page)\s*(\d+)\]/gi;
  const parts = text.split(pageRegex);

  if (parts.length > 1) {
    // Has page markers
    let currentPage = 1;
    for (let i = 0; i < parts.length; i++) {
      if (i % 2 === 1) {
        currentPage = parseInt(parts[i], 10) || currentPage;
      } else {
        const pageText = parts[i].trim();
        if (pageText.length > 0) {
          // Chunk page text if too large
          if (pageText.length <= targetChunkSize * 1.5) {
            chunks.push({
              chunkId: `${fileName}_p${currentPage}_c0`,
              fileName,
              category,
              page: currentPage,
              text: pageText,
            });
          } else {
            const paragraphs = pageText.split(/\n\s*\n/);
            let currentBlock = '';
            let subIdx = 0;

            for (const p of paragraphs) {
              if (currentBlock.length + p.length > targetChunkSize && currentBlock.length > 200) {
                chunks.push({
                  chunkId: `${fileName}_p${currentPage}_c${subIdx++}`,
                  fileName,
                  category,
                  page: currentPage,
                  text: currentBlock.trim(),
                });
                currentBlock = p + '\n';
              } else {
                currentBlock += p + '\n';
              }
            }

            if (currentBlock.trim().length > 0) {
              chunks.push({
                chunkId: `${fileName}_p${currentPage}_c${subIdx}`,
                fileName,
                category,
                page: currentPage,
                text: currentBlock.trim(),
              });
            }
          }
        }
      }
    }
  } else {
    // Plain text without page markers: split by paragraphs
    const paragraphs = text.split(/\n\s*\n/);
    let currentBlock = '';
    let chunkIdx = 0;

    for (const p of paragraphs) {
      if (currentBlock.length + p.length > targetChunkSize && currentBlock.length > 200) {
        chunks.push({
          chunkId: `${fileName}_chk_${chunkIdx++}`,
          fileName,
          category,
          page: null,
          text: currentBlock.trim(),
        });
        currentBlock = p + '\n';
      } else {
        currentBlock += p + '\n';
      }
    }

    if (currentBlock.trim().length > 0) {
      chunks.push({
        chunkId: `${fileName}_chk_${chunkIdx}`,
        fileName,
        category,
        page: null,
        text: currentBlock.trim(),
      });
    }
  }

  return chunks;
}

/**
 * Finds the top relevant chunks for a specific topic, lesson, or knowledge unit.
 */
export function matchRelevantChunks(
  chunks: DocumentChunk[],
  queryTerms: string[],
  maxChunks = 4
): DocumentChunk[] {
  if (!chunks || chunks.length === 0) return [];
  if (!queryTerms || queryTerms.length === 0) return chunks.slice(0, maxChunks);

  // Filter terms and normalize
  const tokens = queryTerms
    .join(' ')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2);

  const scored = chunks.map((chunk) => {
    const chunkLower = chunk.text.toLowerCase();
    let score = 0;
    for (const t of tokens) {
      if (chunkLower.includes(t)) {
        score += 1;
      }
    }
    return { chunk, score };
  });

  scored.sort((a, b) => b.score - a.score);

  const best = scored.filter((s) => s.score > 0).slice(0, maxChunks);
  if (best.length === 0) {
    return chunks.slice(0, maxChunks);
  }
  return best.map((b) => b.chunk);
}

/**
 * Normalizes text for duplicate detection (removes punctuation, excessive spaces, lowercases).
 */
export function normalizeQuestionText(str: string): string {
  if (!str) return '';
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // remove Vietnamese accents for fuzzy similarity
    .replace(/[^\w\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Checks for exact duplicate text after normalization.
 */
export function detectExactDuplicate(q1: string, q2: string): boolean {
  const norm1 = normalizeQuestionText(q1);
  const norm2 = normalizeQuestionText(q2);
  if (!norm1 || !norm2) return false;
  return norm1 === norm2;
}

/**
 * Checks for near-duplicate text using word-level token overlap (Jaccard similarity).
 */
export function detectNearDuplicate(q1: string, q2: string, threshold = 0.75): boolean {
  const norm1 = normalizeQuestionText(q1);
  const norm2 = normalizeQuestionText(q2);
  if (!norm1 || !norm2) return false;
  if (norm1 === norm2) return true;

  const words1 = new Set(norm1.split(' ').filter((w) => w.length > 1));
  const words2 = new Set(norm2.split(' ').filter((w) => w.length > 1));
  if (words1.size === 0 || words2.size === 0) return false;

  let intersection = 0;
  for (const w of words1) {
    if (words2.has(w)) intersection++;
  }
  const union = new Set([...words1, ...words2]).size;
  const similarity = union > 0 ? intersection / union : 0;
  return similarity >= threshold;
}

