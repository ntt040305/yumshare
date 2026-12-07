import { Component, OnDestroy, OnInit } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { Store } from '@ngrx/store';
import { TranslatePipe } from '@ngx-translate/core';
import { Subscription } from 'rxjs';
import { LoginComponent } from '../login/login.component';
import { AuthState } from '../../ngrx/auth/auth.state';
import * as AuthSelectors from '../../ngrx/auth/auth.selectors';

// Phone-only tab bar. Logged-out taps on protected tabs open the login dialog, like the header does.
@Component({
  selector: 'app-bottom-nav',
  standalone: true,
  imports: [RouterModule, MatIconModule, TranslatePipe],
  templateUrl: './bottom-nav.component.html',
  styleUrl: './bottom-nav.component.scss',
})
export class BottomNavComponent implements OnInit, OnDestroy {
  isLoggedIn = false;
  private sub?: Subscription;

  constructor(
    public router: Router,
    private dialog: MatDialog,
    private store: Store<{ auth: AuthState }>,
  ) {}

  ngOnInit() {
    this.sub = this.store
      .select(AuthSelectors.selectIsAuthenticatedByProfile)
      .subscribe(v => (this.isLoggedIn = v));
  }

  ngOnDestroy() {
    this.sub?.unsubscribe();
  }

  go(path: string) {
    if (this.isLoggedIn) {
      this.router.navigate([path]);
    } else {
      this.dialog.open(LoginComponent, { panelClass: 'custom-dialog', autoFocus: false });
    }
  }
}
