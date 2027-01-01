// Online booking: shared by the public page, the clinic's request list and the server.
import { z } from "zod";
import { toMobileNumber } from "./sms";

/** How far ahead patients can book. The first day offered is tomorrow, so the clinic has time to answer. */
export const BOOKING_DAYS = 30;

/** What the public page shows about the clinic. */
export interface BookingInfo {
  clinicName: string;
  /** Phone and address, for the privacy notice. */
  clinicContact: string;
  clinicPhone: string;
  /** Anyone can read what is sent to the demo clinic. */
  isDemo: boolean;
  dentists: { id: string; name: string }[];
  types: { id: string; name: string; duration: number }[];
}

export interface BookingDay {
  /** YYYY-MM-DD */
  date: string;
  times: string[];
}

export const bookingSlotsQuery = z.object({ dentistId: z.string().min(1).max(100), typeId: z.string().min(1).max(50) });

export const bookingInput = bookingSlotsQuery.extend({
  date: z.iso.date(),
  time: z.string().regex(/^\d{2}:\d{2}$/),
  patientName: z.string().trim().min(3).max(100),
  phone: z
    .string()
    .max(30)
    .transform((v) => toMobileNumber(v) ?? "")
    .refine(Boolean, "Geçerli bir cep telefonu yazın."),
  /** Hidden from people; only bots fill it in. */
  website: z.string().max(200).optional(),
});
export type BookingInput = z.input<typeof bookingInput>;

/** A request as the clinic sees it. */
export interface BookingRequest {
  id: string;
  patientName: string;
  phone: string;
  dentist: string;
  treatment: string;
  startsAt: string;
  createdAt: string;
  /** The patient's card, when exactly one has this name and phone number. */
  patientId: string | null;
}

export interface BookingRequests {
  /** Path of the clinic's public page. */
  path: string;
  requests: BookingRequest[];
}

/** What came of an answer: without an SMS the clinic calls the patient. */
export interface BookingAnswer {
  smsSent: boolean;
}

/** "5551112233" -> "0555 111 22 33" */
export const formatMobile = (number: string) => number.replace(/^(\d{3})(\d{3})(\d{2})(\d{2})$/, "0$1 $2 $3 $4");
