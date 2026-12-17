export interface FaqItem {
  id: string;
  questionId: string;
  questionEn: string;
  answerId: string;
  answerEn: string;
  displayOrder: number;
  isFeatured: boolean;
  isActive: boolean;
  categoryId?: string | null;
  category?: { id: string; nameId: string; nameEn: string; slug: string } | null;
  createdAt: string;
  updatedAt: string;
}
