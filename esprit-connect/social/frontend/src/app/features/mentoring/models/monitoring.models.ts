export type UserRole = 'ADMIN' | 'STUDENT' | 'ALUMNI' | 'TEACHER' | 'TEACHER_STAFF' | 'RECRUITER';
export type PresenceStatus = 'ONLINE' | 'AWAY' | 'OFFLINE';
export type HelpOption = 'INTRODUCTION_TO_CONNECTIONS' | 'ANSWER_INDUSTRY_QUESTIONS' | 'OPEN_DOORS_AT_WORKPLACE' | 'MEET_FOR_COFFEE';
export type MentoringGoal = 'MENTOR_YOUNG_PROFESSIONAL' | 'MENTOR_STUDENT' | 'CAREER_ADVICE' | 'RESUME_REVIEW' | 'INTERNSHIP';
export type RequestStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'CANCELLED';
export type RelationshipStatus = 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
export type InteractionType =
  'PROFILE_VIEWED' |
  'MESSAGE_SENT' |
  'DIRECT_MESSAGE_SENT' |
  'VIDEO_CHAT_REQUESTED' |
  'VIDEO_CALL_STARTED' |
  'VIDEO_CALL_ENDED' |
  'HELP_REQUESTED' |
  'HELP_OFFERED' |
  'MENTORING_REQUESTED' |
  'MENTORING_OFFERED' |
  'SCHEDULE_REQUESTED' |
  'MATCHING_RECOMMENDATION_VIEWED';
export type VideoCallStatus = 'REQUESTED' | 'JOINED' | 'ENDED' | 'CANCELLED';
export type MeetingType = 'ESPRIT_VIDEO_CHAT' | 'GOOGLE_HANGOUT' | 'PHONE' | 'IN_PERSON';
export type ScheduleInvitationStatus = 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'CANCELLED';
export type NotificationType = 'SCHEDULING_INVITATION' | 'FOLLOW_REQUEST' | 'VIDEO_CALL_INCOMING';
export type NotificationStatus = 'UNREAD' | 'READ';
export type FollowRequestStatus = 'PENDING' | 'ACCEPTED' | 'DECLINED';

export interface UserSummary {
  id: number;
  fullName: string;
  email: string;
  role: UserRole;
  avatarUrl?: string;
  presenceStatus?: PresenceStatus;
  isOnline?: boolean;
  locationCity?: string;
  locationCountry?: string;
  locationLabel?: string;
  locationAddress?: string;
  locationLatitude?: number;
  locationLongitude?: number;
}

export interface AppUserResponse {
  id: number;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  role: UserRole;
  avatarUrl?: string;
  presenceStatus?: PresenceStatus;
  isOnline?: boolean;
  locationCity?: string;
  locationCountry?: string;
  locationLabel?: string;
  locationAddress?: string;
  locationLatitude?: number;
  locationLongitude?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface AppUserRequest {
  firstName: string;
  lastName: string;
  email: string;
  role: UserRole;
  avatarUrl?: string;
  locationCity?: string;
  locationCountry?: string;
  locationLabel?: string;
  locationAddress?: string;
  locationLatitude?: number;
  locationLongitude?: number;
}

export interface UserLocationRequest {
  locationLabel?: string;
  locationAddress?: string;
  locationCity?: string;
  locationCountry?: string;
  locationLatitude: number;
  locationLongitude: number;
}

export interface UserLocationResponse {
  locationLabel?: string;
  locationAddress?: string;
  locationCity?: string;
  locationCountry?: string;
  locationLatitude?: number;
  locationLongitude?: number;
}

export interface MentorMapItemResponse {
  mentorProfileId?: number;
  userId: number;
  fullName: string;
  avatarUrl?: string;
  companyName?: string;
  jobTitle?: string;
  matchPercentage?: number;
}

export interface MapLocationClusterResponse {
  clusterKey: string;
  locationLabel: string;
  locationAddress?: string;
  locationCity?: string;
  locationCountry?: string;
  latitude: number;
  longitude: number;
  mentorCount: number;
  mentors: MentorMapItemResponse[];
}

export interface GeocodingResult {
  displayName: string;
  label: string;
  address: string;
  city?: string;
  country?: string;
  latitude: number;
  longitude: number;
}

export interface ReferenceResponse {
  id: number;
  name: string;
}

export interface CompanyResponse {
  id: number;
  name: string;
  description?: string;
  logoUrl?: string;
  availableMentors: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface CompanyRequest {
  name: string;
  description?: string;
  logoUrl?: string;
}

export interface IndustryResponse {
  id: number;
  name: string;
  description?: string;
  availableMentors: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface IndustryRequest {
  name: string;
  description?: string;
}

export interface JobFunctionResponse {
  id: number;
  name: string;
  description?: string;
  availableMentors: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface JobFunctionRequest {
  name: string;
  description?: string;
}

export interface MentorProfileResponse {
  id: number;
  user: UserSummary;
  company: ReferenceResponse;
  industry: ReferenceResponse;
  jobFunction: ReferenceResponse;
  jobTitle: string;
  biography?: string;
  fieldOfStudy?: string;
  degree?: string;
  graduationYear?: string;
  institutionProgram?: string;
  otherEducationDegree?: string;
  otherEducationGraduationYear?: string;
  phone?: string;
  address?: string;
  latitude?: number;
  longitude?: number;
  available: boolean;
  matchPercentage: number;
  skills: string[];
  createdAt?: string;
  updatedAt?: string;
}

export interface AiMentorMatchResponse {
  mentorId: number;
  mentorUserId: number;
  mentorName: string;
  jobTitle?: string;
  companyName?: string;
  location?: string;
  avatarUrl?: string;
  matchScore: number;
  reasons: string[];
  matchedCriteria: string[];
}

export interface AiMentorMatchesResponse {
  strategy: 'RULE_BASED' | 'AI_PROVIDER' | string;
  matches: AiMentorMatchResponse[];
}

export interface AiCoachRequest {
  context?: 'DIRECT_MESSAGE' | 'VIDEO_CALL' | 'PROFILE' | string;
  recipientId?: number;
  mentorProfileId?: number;
  draftMessage?: string;
  topic?: string;
}

export interface AiCoachResponse {
  title: string;
  suggestedMessage: string;
  actionItems: string[];
  suggestedQuestions: string[];
  warnings: string[];
}

export interface MessageModerationRequest {
  text: string;
  context?: string;
}

export interface MessageModerationResponse {
  safeToSend: boolean;
  severity: 'NONE' | 'LOW' | 'MEDIUM' | 'HIGH' | string;
  score: number;
  categories: string[];
  warnings: string[];
  suggestedRewrite: string;
}

export interface MentorProfileRequest {
  userId: number;
  companyId: number;
  industryId: number;
  jobFunctionId: number;
  jobTitle: string;
  biography?: string;
  fieldOfStudy?: string;
  degree?: string;
  graduationYear?: string;
  institutionProgram?: string;
  otherEducationDegree?: string;
  otherEducationGraduationYear?: string;
  phone?: string;
  address?: string;
  latitude?: number;
  longitude?: number;
  available?: boolean;
  matchPercentage?: number;
  skills?: string[];
}

export interface MentoringSettingsResponse {
  id: number;
  user: UserSummary;
  maxMentees: number;
  offerHelpOptions: HelpOption[];
  seekHelpOptions: HelpOption[];
  offerMentoringGoals: MentoringGoal[];
  seekMentoringGoals: MentoringGoal[];
  createdAt?: string;
  updatedAt?: string;
}

export interface MentoringSettingsRequest {
  userId?: number;
  maxMentees: number;
  offerHelpOptions: HelpOption[];
  seekHelpOptions: HelpOption[];
  offerMentoringGoals: MentoringGoal[];
  seekMentoringGoals: MentoringGoal[];
}

export interface MentorshipRequestPayload {
  mentorProfileId?: number;
  requesterId?: number;
  message?: string;
  status?: RequestStatus;
}

export interface MentorshipRequestResponse {
  id: number;
  mentorProfile: MentorProfileResponse;
  requester: UserSummary;
  status: RequestStatus;
  message?: string;
  requestedAt?: string;
  respondedAt?: string;
  relationshipId?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface MentorshipRelationshipPayload {
  requestId?: number;
  status?: RelationshipStatus;
  startDate?: string;
  endDate?: string;
  notes?: string;
}

export interface MentorshipRelationshipResponse {
  id: number;
  requestId: number;
  mentorProfile: MentorProfileResponse;
  mentee: UserSummary;
  status: RelationshipStatus;
  startDate: string;
  endDate?: string;
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface StatsItemResponse {
  id: number;
  label: string;
  count: number;
}

export interface DashboardResponse {
  suggestedMentors: MentorProfileResponse[];
  companies: StatsItemResponse[];
  industries: StatsItemResponse[];
  jobFunctions: StatsItemResponse[];
  pendingRequests: number;
}

export interface DirectMessageRequest {
  recipientId: number;
  body: string;
  attachmentName?: string;
  attachmentContentType?: string;
  attachmentDataBase64?: string;
}

export interface DirectMessageResponse {
  id: number;
  conversationId: number;
  sender: UserSummary;
  recipient: UserSummary;
  body: string;
  attachmentName?: string;
  attachmentContentType?: string;
  attachmentDataBase64?: string;
  attachmentDownloadUrl?: string;
  attachmentSizeBytes?: number;
  readAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface DirectConversationResponse {
  id: number;
  contact: UserSummary;
  lastMessage?: DirectMessageResponse;
  unreadCount?: number;
  lastMessageAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface VideoCallRequest {
  recipientId: number;
  mentorProfileId?: number;
  meetingId?: string;
  displayName?: string;
}

export interface VideoCallEndRequest {
  durationSeconds?: number;
}

export interface VideoCallResponse {
  id: number;
  initiator: UserSummary;
  recipient: UserSummary;
  mentorProfileId?: number;
  meetingId: string;
  displayName?: string;
  status: VideoCallStatus;
  startedAt?: string;
  endedAt?: string;
  durationSeconds?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface UserInteractionRequest {
  targetUserId?: number;
  targetMentorProfileId?: number;
  type: InteractionType;
  summary: string;
  metadata?: string;
}

export interface UserInteractionResponse {
  id: number;
  actor: UserSummary;
  targetUser?: UserSummary;
  targetMentorProfileId?: number;
  type: InteractionType;
  summary: string;
  metadata?: string;
  occurredAt: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ScheduleInvitationRequest {
  recipientId: number;
  mentorProfileId?: number;
  fromDateTime: string;
  toDateTime: string;
  timezone: string;
  meetingType: MeetingType;
  topic: string;
  bodyHtml?: string;
}

export interface ScheduleInvitationResponse {
  id: number;
  sender: UserSummary;
  recipient: UserSummary;
  mentorProfileId?: number;
  fromDateTime: string;
  toDateTime: string;
  timezone: string;
  meetingType: MeetingType;
  topic: string;
  bodyHtml?: string;
  status: ScheduleInvitationStatus;
  createdAt?: string;
  updatedAt?: string;
}

export interface NotificationActor {
  userId: number;
  displayName?: string;
  avatarUrl?: string;
  presenceStatus?: PresenceStatus;
  isOnline?: boolean;
}

export interface NotificationResponse {
  id: number;
  type: NotificationType;
  senderUserId: number;
  receiverUserId: number;
  senderName?: string;
  receiverName?: string;
  sender?: NotificationActor;
  receiver?: NotificationActor;
  title: string;
  message: string;
  status: NotificationStatus;
  followRequestStatus?: FollowRequestStatus;
  actionUrl?: string;
  metadata?: Record<string, unknown>;
  createdAt?: string;
  updatedAt?: string;
  readAt?: string;
}

export interface MatchingScoreRequest {
  userId?: number;
  mentorProfileId: number;
  score: number;
  recommended?: boolean;
  reasons?: string[];
}

export interface MatchingScoreResponse {
  id: number;
  user: UserSummary;
  mentorProfile: MentorProfileResponse;
  score: number;
  recommended: boolean;
  reasons: string[];
  calculatedAt: string;
  createdAt?: string;
  updatedAt?: string;
}
