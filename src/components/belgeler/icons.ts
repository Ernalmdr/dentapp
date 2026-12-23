import { Barcode, BedDouble, ChartLine, Coins, FileHeart, FileSignature, Handshake, IdCard, Package, ReceiptText, type LucideIcon } from "lucide-react";
import type { DocumentCategoryId, DocumentTypeId } from "@/lib/document-library";

export const TYPE_ICONS: Record<DocumentTypeId, LucideIcon> = {
  prescription: FileHeart,
  consent: FileSignature,
  report: BedDouble,
  card: IdCard,
  invoice: ReceiptText,
  receipt: Coins,
  contract: Handshake,
  cash: ChartLine,
  label: Barcode,
};

export const CATEGORY_ICONS: Record<DocumentCategoryId, LucideIcon> = { patient: IdCard, finance: Coins, stock: Package };
