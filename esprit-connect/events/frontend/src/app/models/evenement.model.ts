export interface Evenement {
  idEvenement?: number;
  name: string;
  location?: string;
  linkUrl?: string;
  eventExternalId?: string;
  imageUrl?: string;
  startDate: string;
  endDate: string;
  description?: string;
  registrationOption?: string;
  maxParticipants?: number | null;
  inviteAudience?: boolean;
  inscriptions?: Inscription[];
}

export interface Inscription {
  idInscription?: number;
  nomParticipant: string;
  prenomParticipant: string;
  emailParticipant: string;
  dateInscription?: string;
  status?: string;
  evenement?: Partial<Evenement>;
}

export interface InscriptionDTO {
  nomParticipant: string;
  prenomParticipant: string;
  emailParticipant: string;
  evenementId: number;
}
