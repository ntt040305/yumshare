import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { Store } from '@ngrx/store';
import { TranslatePipe } from '@ngx-translate/core';
import { filter, switchMap, take } from 'rxjs';
import { HistoryService, ViewedRecipe } from '../../services/history/history.service';
import { selectUserId } from '../../ngrx/auth/auth.selectors';

// "Recently viewed": every recipe the signed-in user has opened
@Component({
  selector: 'app-history',
  standalone: true,
  imports: [CommonModule, TranslatePipe],
  templateUrl: './history.component.html',
  styleUrl: './history.component.scss',
})
export class HistoryComponent implements OnInit {
  items: ViewedRecipe[] = [];
  loading = true;

  constructor(
    private store: Store,
    private history: HistoryService,
    private router: Router,
  ) {}

  ngOnInit() {
    this.store
      .select(selectUserId)
      .pipe(
        filter((id): id is string => !!id),
        take(1),
        switchMap(id => this.history.getMyHistory(id)),
      )
      .subscribe({
        next: items => {
          this.items = items;
          this.loading = false;
        },
        error: () => (this.loading = false),
      });
  }

  open(id: string) {
    this.router.navigate(['/recipe-detail', id]);
  }
}
