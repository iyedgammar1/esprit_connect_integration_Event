import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { MentorProfileService } from '../../services/mentor-profile.service';
import { AppUserResponse, MentorProfileResponse, UserRole } from '../../models/monitoring.models';
import { UserService } from '../../services/user.service';

interface CurrentProfile {
  industryId?: number;
  companyId?: number;
  jobFunctionId?: number;
  jobTitle?: string;
  locationCity?: string;
  locationCountry?: string;
}

type DirectoryTab = 'all' | 'location' | 'mentors';
type SortMode = 'alphabetically' | 'recentlyJoined' | 'recentlyOnline';
type FilterSection = 'affiliation' | 'getInvolved' | 'mentoring' | 'esprit' | 'work' | 'education';
type OptionGroup = 'offeringHelp' | 'seekingHelp' | 'offeringMentoring' | 'seekingMentoring';

interface DirectoryMentor {
  id: number;
  userId: number;
  fullName: string;
  roleLabel: string;
  role: UserRole;
  title: string;
  schoolLine: string;
  company: string;
  industry: string;
  jobFunction: string;
  degree: string;
  graduationYear: string;
  institution: string;
  location: string;
  userLocationCity: string;
  userLocationCountry: string;
  matchPercentage: number;
  available: boolean;
  recentlyJoinedRank: number;
  recentlyOnlineRank: number;
  helpOptions: string[];
  offeringMentoring: string[];
  seekingMentoring: string[];
  skills: string[];
  source?: MentorProfileResponse;
}

interface FilterOption {
  label: string;
  value: string;
}

@Component({
  selector: 'app-mentor-directory',
  templateUrl: './mentor-directory.component.html',
  styleUrls: ['./mentor-directory.component.css']
})
export class MentorDirectoryComponent implements OnInit {
  mentors: DirectoryMentor[] = [];
  locationMentors: DirectoryMentor[] = [];
  currentUser?: AppUserResponse;
  private currentProfile?: CurrentProfile;
  search = '';
  firstName = '';
  lastName = '';
  affiliationSearch = '';
  optionSearch: Record<string, string> = {
    offeringHelp: '',
    seekingHelp: '',
    offeringMentoring: '',
    seekingMentoring: ''
  };
  activeTab: DirectoryTab = 'all';
  sortMode: SortMode = 'alphabetically';
  isSortOpen = false;
  expandedSections: Record<FilterSection, boolean> = {
    affiliation: false,
    getInvolved: false,
    mentoring: false,
    esprit: false,
    work: false,
    education: false
  };
  openOptionGroup?: OptionGroup;
  selectedAffiliations = new Set<string>();
  selectedOptions: Record<OptionGroup, Set<string>> = {
    offeringHelp: new Set<string>(),
    seekingHelp: new Set<string>(),
    offeringMentoring: new Set<string>([
      'Mentor a young professional',
      'Mentor a student',
      'Career advice',
      'Resume review',
      'Internship'
    ]),
    seekingMentoring: new Set<string>()
  };
  fieldOfStudy = '';
  degree = '';
  graduationYear = '';
  institution = '';
  company = '';
  industry = '';
  jobFunction = '';
  otherDegree = '';
  otherGraduationYear = '';

  readonly affiliationOptions: FilterOption[] = [
    { label: 'Student', value: 'STUDENT' },
    { label: 'Alumni', value: 'ALUMNI' },
    { label: 'Company', value: 'COMPANY' },
    { label: 'Teacher/Staff', value: 'TEACHER' }
  ];
  readonly helpOptions = [
    'Introduction to connections',
    'Answer industry specific questions',
    'Open doors at workplace',
    'Meet for coffee'
  ];
  readonly mentoringOptions = [
    'Mentor a young professional',
    'Mentor a student',
    'Career advice',
    'Resume review',
    'Internship'
  ];
  readonly sortOptions: { label: string; value: SortMode }[] = [
    { label: 'Alphabetically', value: 'alphabetically' },
    { label: 'Recently joined', value: 'recentlyJoined' },
    { label: 'Recently online', value: 'recentlyOnline' }
  ];

  message = '';
  error = '';
  locationError = '';

  constructor(
    private mentorService: MentorProfileService,
    private userService: UserService,
    private route: ActivatedRoute,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.route.queryParamMap.subscribe(params => {
      const tab = params.get('tab');
      this.activeTab = this.isDirectoryTab(tab) ? tab : 'all';
      this.expandedSections.mentoring = this.activeTab === 'mentors';
      this.applyQueryFilters(params);
      if (this.activeTab === 'location') {
        this.loadLocationMentors();
      }
    });
    this.loadCurrentUser();
    this.load();
  }

  get filteredMentors(): DirectoryMentor[] {
    const searchTerm = this.normalize(this.search);
    const first = this.normalize(this.firstName);
    const last = this.normalize(this.lastName);
    const field = this.normalize(this.fieldOfStudy);
    const degree = this.normalize(this.degree);
    const year = this.normalize(this.graduationYear);
    const institution = this.normalize(this.institution);
    const company = this.normalize(this.company);
    const industry = this.normalize(this.industry);
    const job = this.normalize(this.jobFunction);
    const otherDegree = this.normalize(this.otherDegree);
    const otherYear = this.normalize(this.otherGraduationYear);

    return this.activeTabMentors
      .filter(mentor => {
        const fullText = this.normalize([
          mentor.fullName,
          mentor.roleLabel,
          mentor.title,
          mentor.schoolLine,
          mentor.company,
          mentor.industry,
          mentor.jobFunction,
          mentor.institution,
          mentor.location,
          mentor.userLocationCity,
          mentor.userLocationCountry,
          mentor.skills.join(' ')
        ].join(' '));
        const nameParts = mentor.fullName.split(/\s+/);
        const mentorFirstName = this.normalize(nameParts[0] || '');
        const mentorLastName = this.normalize(nameParts.slice(1).join(' '));

        return (!searchTerm || fullText.includes(searchTerm)) &&
          (!first || mentorFirstName.includes(first)) &&
          (!last || mentorLastName.includes(last)) &&
          (!this.selectedAffiliations.size || this.selectedAffiliations.has(mentor.role)) &&
          (!field || this.normalize(mentor.title).includes(field) || this.normalize(mentor.schoolLine).includes(field)) &&
          (!degree || this.normalize(mentor.degree).includes(degree)) &&
          (!year || mentor.graduationYear.includes(year)) &&
          (!institution || this.normalize(mentor.institution).includes(institution)) &&
          (!company || this.normalize(mentor.company).includes(company)) &&
          (!industry || this.normalize(mentor.industry).includes(industry)) &&
          (!job || this.normalize(mentor.jobFunction).includes(job)) &&
          (!otherDegree || this.normalize(mentor.degree).includes(otherDegree)) &&
          (!otherYear || mentor.graduationYear.includes(otherYear)) &&
          this.matchesSelected(mentor.helpOptions, 'offeringHelp') &&
          this.matchesSelected(mentor.helpOptions, 'seekingHelp') &&
          this.matchesSelected(mentor.offeringMentoring, 'offeringMentoring') &&
          this.matchesSelected(mentor.seekingMentoring, 'seekingMentoring');
      })
      .sort((a, b) => this.compareMentors(a, b));
  }

  get activeTabMentors(): DirectoryMentor[] {
    const withoutCurrentUser = (items: DirectoryMentor[]) =>
      items.filter(mentor => mentor.userId !== this.currentUser?.id);
    if (this.activeTab === 'location') {
      const source = this.locationMentors.length
        ? this.locationMentors
        : this.mentors.filter(mentor => this.matchesCurrentUserLocation(mentor));
      return withoutCurrentUser(source);
    }
    if (this.activeTab === 'mentors') {
      return withoutCurrentUser(this.mentors.filter(mentor => mentor.available));
    }
    return withoutCurrentUser(this.mentors);
  }

  get registeredUsersLabel(): string {
    return `${this.activeTabMentors.length} Registered Users`;
  }

  get sortLabel(): string {
    return this.sortOptions.find(option => option.value === this.sortMode)?.label || 'Alphabetically';
  }

  get offeringMentoringSummary(): string {
    return this.selectionSummary('offeringMentoring');
  }

  get seekingMentoringSummary(): string {
    return this.selectionSummary('seekingMentoring');
  }

  load(): void {
    forkJoin({
      mentors: this.mentorService.getAll().pipe(catchError(() => of([] as MentorProfileResponse[]))),
      mine: this.mentorService.getMine().pipe(catchError(() => of(null as MentorProfileResponse | null)))
    }).subscribe(({ mentors, mine }) => {
      if (mine) {
        this.currentProfile = {
          industryId: mine.industry?.id,
          companyId: mine.company?.id,
          jobFunctionId: mine.jobFunction?.id,
          jobTitle: mine.jobTitle,
          locationCity: mine.user?.locationCity,
          locationCountry: mine.user?.locationCountry
        };
      }
      if (mentors.length) {
        this.mentors = mentors.map((mentor, index) => this.toDirectoryMentor(mentor, index));
        this.error = '';
      } else {
        this.mentors = [];
        this.error = 'Impossible de charger les mentors depuis le backend.';
      }
    });
  }

  loadCurrentUser(): void {
    this.userService.getCurrent().subscribe({
      next: user => {
        this.currentUser = user;
        if (!this.currentProfile) {
          this.currentProfile = {
            locationCity: user.locationCity,
            locationCountry: user.locationCountry
          };
        } else {
          this.currentProfile.locationCity = this.currentProfile.locationCity || user.locationCity;
          this.currentProfile.locationCountry = this.currentProfile.locationCountry || user.locationCountry;
        }
        this.mentors = this.mentors.map(m => ({
          ...m,
          matchPercentage: this.calculateMatchScore(m)
        }));
      },
      error: () => this.currentUser = undefined
    });
  }

  loadLocationMentors(): void {
    this.mentorService.getByCurrentLocation().subscribe({
      next: mentors => {
        this.locationMentors = mentors.map((mentor, index) => this.toDirectoryMentor(mentor, index));
        this.locationError = '';
      },
      error: () => {
        this.locationMentors = [];
        this.locationError = 'Impossible de charger les profils de votre localisation.';
      }
    });
  }

  setTab(tab: DirectoryTab): void {
    this.activeTab = tab;
    this.expandedSections.mentoring = tab === 'mentors';
    if (tab === 'location') {
      this.loadLocationMentors();
    }
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { tab },
      queryParamsHandling: 'merge',
      replaceUrl: true
    });
  }

  clearSearch(): void {
    this.search = '';
  }

  setSort(mode: SortMode): void {
    this.sortMode = mode;
    this.isSortOpen = false;
  }

  toggleSection(section: FilterSection): void {
    this.expandedSections[section] = !this.expandedSections[section];
  }

  toggleOptionGroup(group: OptionGroup): void {
    this.openOptionGroup = this.openOptionGroup === group ? undefined : group;
  }

  toggleAffiliation(value: string): void {
    this.toggleSetValue(this.selectedAffiliations, value);
  }

  toggleOption(group: OptionGroup, value: string): void {
    this.toggleSetValue(this.selectedOptions[group], value);
  }

  isAffiliationChecked(value: string): boolean {
    return this.selectedAffiliations.has(value);
  }

  isOptionChecked(group: OptionGroup, value: string): boolean {
    return this.selectedOptions[group].has(value);
  }

  filteredAffiliations(): FilterOption[] {
    const term = this.normalize(this.affiliationSearch);
    return this.affiliationOptions.filter(option => !term || this.normalize(option.label).includes(term));
  }

  filteredOptions(group: OptionGroup): string[] {
    const term = this.normalize(this.optionSearch[group]);
    const source = group === 'offeringMentoring' || group === 'seekingMentoring'
      ? this.mentoringOptions
      : this.helpOptions;
    return source.filter(option => !term || this.normalize(option).includes(term));
  }

  resetFilters(): void {
    this.search = '';
    this.firstName = '';
    this.lastName = '';
    this.affiliationSearch = '';
    this.optionSearch = {
      offeringHelp: '',
      seekingHelp: '',
      offeringMentoring: '',
      seekingMentoring: ''
    };
    this.selectedAffiliations.clear();
    Object.values(this.selectedOptions).forEach(set => set.clear());
    this.fieldOfStudy = '';
    this.degree = '';
    this.graduationYear = '';
    this.institution = '';
    this.company = '';
    this.industry = '';
    this.jobFunction = '';
    this.otherDegree = '';
    this.otherGraduationYear = '';
    this.sortMode = 'alphabetically';
    this.openOptionGroup = undefined;
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        tab: this.activeTab,
        company: null,
        industry: null,
        jobFunction: null,
        section: null
      },
      queryParamsHandling: 'merge',
      replaceUrl: true
    });
  }

  openProfile(mentor: DirectoryMentor): void {
    if (mentor.userId === this.currentUser?.id) {
      this.error = 'Vous ne pouvez pas ouvrir votre propre profil comme mentor.';
      return;
    }
    const source = mentor.source;
    this.router.navigate(['/mentoring/profile', mentor.id], { state: { mentor: source } });
  }

  trackByMentor(_: number, mentor: DirectoryMentor): number {
    return mentor.id;
  }

  private matchesSelected(values: string[], group: OptionGroup): boolean {
    const selected = this.selectedOptions[group];
    return !selected.size || values.some(value => selected.has(value));
  }

  private compareMentors(a: DirectoryMentor, b: DirectoryMentor): number {
    if (this.sortMode === 'recentlyJoined') {
      return a.recentlyJoinedRank - b.recentlyJoinedRank;
    }
    if (this.sortMode === 'recentlyOnline') {
      return a.recentlyOnlineRank - b.recentlyOnlineRank;
    }
    return a.fullName.localeCompare(b.fullName);
  }

  private isDirectoryTab(value: string | null): value is DirectoryTab {
    return value === 'all' || value === 'location' || value === 'mentors';
  }

  private selectionSummary(group: OptionGroup): string {
    const selected = Array.from(this.selectedOptions[group]);
    if (!selected.length) {
      return group.includes('Mentoring') ? 'Seeking mentoring' : 'Offering Help';
    }
    return selected.join(', ');
  }

  private toggleSetValue(set: Set<string>, value: string): void {
    if (set.has(value)) {
      set.delete(value);
      return;
    }
    set.add(value);
  }

  private applyQueryFilters(params: import('@angular/router').ParamMap): void {
    const company = params.get('company');
    const industry = params.get('industry');
    const jobFunction = params.get('jobFunction');
    const section = params.get('section');

    if (company !== null) {
      this.company = company;
      this.expandedSections.work = true;
    }
    if (industry !== null) {
      this.industry = industry;
      this.expandedSections.work = true;
    }
    if (jobFunction !== null) {
      this.jobFunction = jobFunction;
      this.expandedSections.work = true;
    }
    if (section === 'work') {
      this.expandedSections.work = true;
    }
    if (section === 'esprit') {
      this.expandedSections.esprit = true;
    }
  }

  calculateMatchScore(mentor: DirectoryMentor): number {
    if (!this.currentProfile) {
      return mentor.matchPercentage ?? 0;
    }
    let score = 0;
    const p = this.currentProfile;
    const src = mentor.source;
    if (p.industryId && src?.industry?.id && p.industryId === src.industry.id) {
      score += 20;
    }
    if (p.companyId && src?.company?.id && p.companyId === src.company.id) {
      score += 20;
    }
    if (p.jobTitle && src?.jobTitle && this.normalize(p.jobTitle) === this.normalize(src.jobTitle)) {
      score += 20;
    }
    if (p.jobFunctionId && src?.jobFunction?.id && p.jobFunctionId === src.jobFunction.id) {
      score += 20;
    }
    const curCity = this.normalize(p.locationCity || '');
    const curCountry = this.normalize(p.locationCountry || '');
    const mCity = this.normalize(mentor.userLocationCity);
    const mCountry = this.normalize(mentor.userLocationCountry);
    if ((curCity && mCity && curCity === mCity) || (curCountry && mCountry && curCountry === mCountry)) {
      score += 20;
    }
    return score;
  }

  private toDirectoryMentor(mentor: MentorProfileResponse, index: number): DirectoryMentor {
    const title = mentor.jobTitle || 'Student';
    const institution = mentor.institutionProgram || `${mentor.company?.name || 'Esprit'} - ${mentor.jobFunction?.name || 'Program'}`;
    const fieldOfStudy = mentor.fieldOfStudy || mentor.industry?.name || 'Computing';
    const schoolLine = mentor.biography || `${fieldOfStudy}, ${institution}`;
    return {
      id: mentor.id ?? mentor.user.id,
      userId: mentor.user.id,
      fullName: mentor.user.fullName,
      roleLabel: this.roleLabel(mentor.user.role),
      role: mentor.user.role,
      title,
      schoolLine,
      company: mentor.company?.name || 'Esprit',
      industry: mentor.industry?.name || fieldOfStudy,
      jobFunction: mentor.jobFunction?.name || 'Engineering',
      degree: mentor.degree || 'Engineering degree',
      graduationYear: mentor.graduationYear || '',
      institution,
      location: mentor.address || 'Tunis',
      userLocationCity: mentor.user.locationCity || '',
      userLocationCountry: mentor.user.locationCountry || '',
      matchPercentage: mentor.matchPercentage ?? 0,
      available: mentor.available,
      recentlyJoinedRank: index + 1,
      recentlyOnlineRank: this.onlineRankFor(index),
      helpOptions: this.helpOptions,
      offeringMentoring: this.mentoringOptions,
      seekingMentoring: index % 2 === 0 ? this.mentoringOptions.slice(0, 3) : this.mentoringOptions.slice(2),
      skills: mentor.skills || [],
      source: mentor
    };
  }

  private roleLabel(role: UserRole): string {
    if (role === 'ALUMNI') {
      return 'Alumni';
    }
    if (role === 'TEACHER') {
      return 'Teacher/Staff';
    }
    return role === 'STUDENT' ? 'Student' : 'Company';
  }

  private onlineRankFor(index: number): number {
    return [2, 1, 4, 3, 5, 6][index] || index + 1;
  }

  private matchesCurrentUserLocation(mentor: DirectoryMentor): boolean {
    const currentCity = this.normalize(this.currentUser?.locationCity || '');
    const currentCountry = this.normalize(this.currentUser?.locationCountry || '');
    if (!currentCity && !currentCountry) {
      return true;
    }

    const mentorCity = this.normalize(mentor.userLocationCity);
    const mentorCountry = this.normalize(mentor.userLocationCountry);
    const profileLocation = this.normalize(mentor.location);
    const cityMatches = !currentCity || mentorCity === currentCity || profileLocation.includes(currentCity);
    const countryMatches = !currentCountry || mentorCountry === currentCountry || profileLocation.includes(currentCountry);
    return cityMatches && countryMatches;
  }

  private normalize(value: string): string {
    return value.trim().toLowerCase();
  }
}
