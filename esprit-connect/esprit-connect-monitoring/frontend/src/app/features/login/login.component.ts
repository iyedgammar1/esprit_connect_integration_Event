import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AppUserResponse, UserRole } from '../../core/models/monitoring.models';
import { AuthService } from '../../core/services/auth.service';
import { UserService } from '../../core/services/user.service';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css']
})
export class LoginComponent implements OnInit {
  users: AppUserResponse[] = [];
  filteredUsers: AppUserResponse[] = [];
  search = '';
  selectedUserId: number | null = null;
  loadingUsers = true;
  loggingIn = false;
  error = '';

  constructor(
    private userService: UserService,
    private authService: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.userService.getAll().subscribe({
      next: users => {
        this.users = users.slice().sort((a, b) => a.fullName.localeCompare(b.fullName));
        this.applyFilter();
        this.loadingUsers = false;
      },
      error: () => {
        this.error = 'Impossible de charger les profils de test. Verifiez que le backend est demarre.';
        this.loadingUsers = false;
      }
    });
  }

  onSearchChange(): void {
    this.applyFilter();
  }

  selectUser(user: AppUserResponse): void {
    this.selectedUserId = user.id;
    this.error = '';
  }

  login(): void {
    if (!this.selectedUserId || this.loggingIn) {
      return;
    }

    this.loggingIn = true;
    this.error = '';

    this.authService.login(this.selectedUserId).subscribe({
      next: () => {
        this.loggingIn = false;
        this.router.navigate(['/monitoring/find']);
      },
      error: () => {
        this.loggingIn = false;
        this.error = 'Connexion impossible pour ce profil. Reessayez ou choisissez un autre utilisateur.';
      }
    });
  }

  roleLabel(role: UserRole): string {
    switch (role) {
      case 'ADMIN':
        return 'Admin';
      case 'STUDENT':
        return 'Etudiant';
      case 'ALUMNI':
        return 'Alumni / Mentor';
      case 'TEACHER':
        return 'Enseignant';
      default:
        return role;
    }
  }

  isOnline(user: AppUserResponse): boolean {
    return user.isOnline === true || user.presenceStatus === 'ONLINE';
  }

  private applyFilter(): void {
    const term = this.normalize(this.search);
    this.filteredUsers = this.users.filter(user => {
      if (!term) {
        return true;
      }
      return (
        this.normalize(user.fullName).includes(term) ||
        this.normalize(user.email).includes(term) ||
        this.normalize(user.role).includes(term)
      );
    });
  }

  private normalize(value: string | undefined): string {
    return (value || '').trim().toLowerCase();
  }
}
