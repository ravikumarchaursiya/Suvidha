import { LanguageSwitcherComponent } from '../../shared/components/language-switcher';
import { TranslatePipe } from '../../core/config/locale';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatMenuModule } from '@angular/material/menu';
import { UserStore, UserRecord } from './store';

@Component({
  standalone: true,
  imports: [MatMenuModule, LanguageSwitcherComponent, TranslatePipe, FormsModule, RouterLink],
  templateUrl: './users.component.html',
  styleUrl: './users.component.scss',
})
export class UsersComponent {
  readonly store = inject(UserStore);
  readonly roles = this.store.availableRoles();
  search = '';
  role = '';
  centre = '';
  status = '';
  notice = '';
  error = '';
  selected = new Set<string>();
  draft?: UserRecord;
  operation = 'Activate';
  assigned = 'Viewer';
  targets: string[] = [];
  get rows() {
    return this.store
      .users()
      .filter(
        (u) =>
          (!this.role || u.role === this.role) &&
          (!this.centre || u.centre === this.centre) &&
          (!this.status || u.status === this.status) &&
          [u.name, u.email, u.id]
            .join(' ')
            .toLowerCase()
            .includes(this.search.trim().toLowerCase()),
      );
  }
  get centres() {
    return [...new Set(this.store.users().map((u) => u.centre))];
  }
  selectVisible(checked: boolean) {
    for (const user of this.rows) {
      if (checked) this.selected.add(user.id);
      else this.selected.delete(user.id);
    }
  }
  get affectedUsers() {
    return this.store.users().filter((user) => this.targets.includes(user.id));
  }
  get visible() {
    return this.rows.filter((u) => this.selected.has(u.id));
  }
  get metrics() {
    const users = this.store.users();
    return [
      ['Total users', users.length],
      ['Active', users.filter((u) => u.status === 'Active').length],
      ['Inactive', users.filter((u) => u.status === 'Inactive').length],
      ['Super Admin', users.filter((u) => u.role === 'Super Admin').length],
    ];
  }
  reset() {
    this.search = '';
    this.role = '';
    this.centre = '';
    this.status = '';
  }
  edit(u: UserRecord, dialog: HTMLDialogElement) {
    this.error = '';
    this.draft = { ...u };
    dialog.showModal();
  }
  save(dialog: HTMLDialogElement) {
    const u = this.draft;
    if (!u || !u.name.trim() || !u.centre.trim()) return;
    if (
      this.store
        .users()
        .some(
          (other) =>
            other.id !== u.id && other.email.toLowerCase() === u.email.trim().toLowerCase(),
        )
    ) {
      this.error = 'This email already exists.';
      return;
    }
    this.persist(
      this.store
        .users()
        .map((old) =>
          old.id === u.id
            ? { ...u, name: u.name.trim(), email: u.email.trim(), centre: u.centre.trim() }
            : old,
        ),
      dialog,
    );
  }
  toggleAccount(user: UserRecord, dialog: HTMLDialogElement) {
    this.targets = [user.id];
    this.operation = user.status === 'Active' ? 'Deactivate' : 'Activate';
    this.error = '';
    dialog.showModal();
  }
  confirm(dialog: HTMLDialogElement) {
    this.targets = this.visible.map((u) => u.id);
    this.error = '';
    dialog.showModal();
  }
  apply(dialog: HTMLDialogElement) {
    const updated = this.store.users().map((u) => {
      if (!this.targets.includes(u.id)) return u;
      if (this.operation === 'Assign role')
        return { ...u, role: this.assigned as UserRecord['role'] };
      const status: UserRecord['status'] = this.operation === 'Activate' ? 'Active' : 'Inactive';
      return { ...u, status };
    });
    this.persist(updated, dialog);
  }
  persist(users: UserRecord[], dialog: HTMLDialogElement) {
    try {
      localStorage.setItem('suvidha.users', JSON.stringify(users));
    } catch {
      this.error = 'Unable to save on this device';
      return;
    }
    this.store.users.set(users);
    this.selected.clear();
    this.notice = 'Directory updated';
    dialog.close();
  }
}
