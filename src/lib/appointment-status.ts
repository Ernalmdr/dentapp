/** Appointment statuses, in the order they are offered. Same values as the database enum. */
export const APPOINTMENT_STATUSES = ["Bekliyor", "Devam Ediyor", "Tamamlandı", "Gelmedi", "İptal"] as const;
export type AppointmentStatus = (typeof APPOINTMENT_STATUSES)[number];

/** The patient was seen: only these count as a visit. */
export const ATTENDED_STATUSES: AppointmentStatus[] = ["Devam Ediyor", "Tamamlandı"];

/** The appointment did not take place: its time is free again and reports leave it out. */
export const NOT_HELD_STATUSES: AppointmentStatus[] = ["Gelmedi", "İptal"];

export const isHeld = (status: AppointmentStatus) => !NOT_HELD_STATUSES.includes(status);
