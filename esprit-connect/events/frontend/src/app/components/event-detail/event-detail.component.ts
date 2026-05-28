import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterModule, Router } from '@angular/router';
import { EvenementService } from '../../services/evenement.service';
import { ModuleNavigationService } from '../../services/module-navigation.service';
import { Evenement, Inscription, InscriptionDTO } from '../../models/evenement.model';
import { EventsSidebarComponent } from '../events-sidebar/events-sidebar.component';

@Component({
  selector: 'app-event-detail',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, EventsSidebarComponent],
  templateUrl: './event-detail.component.html',
  styleUrls: ['./event-detail.component.css']
})
export class EventDetailComponent implements OnInit {
  evenement: Evenement | null = null;
  inscriptions: Inscription[] = [];
  loading = true;
  loadingReg = false;
  errorMsg = '';
  successMsg = '';
  showRsvpForm = false;

  rsvpForm: InscriptionDTO = {
    nomParticipant: '',
    prenomParticipant: '',
    emailParticipant: '',
    evenementId: 0
  };

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private evenementService: EvenementService,
    public nav: ModuleNavigationService
  ) {}

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.rsvpForm.evenementId = +id;
      this.evenementService.getEvenementById(+id).subscribe({
        next: (ev) => {
          this.evenement = ev;
          this.loading = false;
          this.loadInscriptions(+id);
        },
        error: () => {
          this.errorMsg = 'Événement introuvable.';
          this.loading = false;
        }
      });
    }
  }

  loadInscriptions(id: number): void {
    this.evenementService.getInscriptionsByEvenement(id).subscribe({
      next: (list) => this.inscriptions = list,
      error: () => {}
    });
  }

  submitRsvp(): void {
    if (!this.rsvpForm.nomParticipant || !this.rsvpForm.prenomParticipant || !this.rsvpForm.emailParticipant) {
      this.errorMsg = 'Tous les champs sont obligatoires.';
      return;
    }
    this.loadingReg = true;
    this.errorMsg = '';
    this.successMsg = '';

    this.evenementService.inscrire(this.rsvpForm).subscribe({
      next: (newInscription) => {
        this.loadingReg = false;
        this.successMsg = `Inscription confirmée ! Bienvenue ${this.rsvpForm.prenomParticipant} ${this.rsvpForm.nomParticipant} !`;
        this.showRsvpForm = false;
        // reset form
        this.rsvpForm = {
          nomParticipant: '',
          prenomParticipant: '',
          emailParticipant: '',
          evenementId: this.rsvpForm.evenementId
        };
        // reload participants list to update count
        this.loadInscriptions(this.rsvpForm.evenementId);
        // auto-clear success after 4 seconds
        setTimeout(() => this.successMsg = '', 4000);
      },
      error: (err) => {
        this.loadingReg = false;
        // show the exact backend message
        this.errorMsg = err?.error?.message
          || err?.error
          || err?.message
          || 'Erreur lors de l\'inscription.';
      }
    });
  }

  annuler(idInscription: number): void {
    if (confirm('Annuler cette inscription ?')) {
      this.evenementService.annulerInscription(idInscription).subscribe({
        next: () => {
          this.successMsg = 'Inscription annulée.';
          this.loadInscriptions(this.rsvpForm.evenementId);
          setTimeout(() => this.successMsg = '', 3000);
        },
        error: () => alert('Erreur lors de l\'annulation.')
      });
    }
  }

  formatDate(dateStr: string): string {
    return new Date(dateStr).toLocaleDateString('fr-FR', {
      weekday: 'long', day: '2-digit', month: 'long', year: 'numeric'
    });
  }

  formatTime(dateStr: string): string {
    return new Date(dateStr).toLocaleTimeString('fr-FR', {
      hour: '2-digit', minute: '2-digit'
    });
  }

  get registrationLabel(): string {
    switch (this.evenement?.registrationOption) {
      case 'INTERNAL_RSVP': return 'Internal RSVP';
      case 'EXTERNAL_URL': return 'External registration via URL';
      case 'EMBEDDED_FORM': return 'Registration form embedded in description';
      default: return this.evenement?.registrationOption || '';
    }
  }

  get spotsLeft(): string {
    if (!this.evenement?.maxParticipants) return 'Unlimited';
    const left = this.evenement.maxParticipants - this.inscriptions.length;
    return left > 0 ? `${left} spots left` : 'Complet';
  }

  get participantCount(): number {
    return this.inscriptions.length;
  }

  get maxParticipants(): number | null {
    return this.evenement?.maxParticipants ?? null;
  }

  goBack(): void {
    this.router.navigate(['/events']);
  }
}
