import { Component, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

/**
 * Tela de aquisição comercial: substitui o antigo auto-cadastro aberto por
 * contato direto para implantação assistida do ERP na oficina.
 */
@Component({
  selector: 'cp-register-page',
  standalone: true,
  imports: [RouterLink, MatIconModule],
  templateUrl: './register.page.html',
  styleUrl: '../auth-form.css',
})
export class RegisterPage {
  protected readonly whatsappUrl =
    'https://wa.me/5511982391515?text=' +
    encodeURIComponent('Olá Eduardo! Quero adquirir o PhyPass ERP para a minha oficina.');
  protected readonly email = 'eduardo.mlj@hotmail.com';
  protected readonly phoneDisplay = '(11) 98239-1515';
  protected readonly landingUrl = 'https://phyclop.com.br';

  protected readonly copied = signal<'phone' | 'email' | null>(null);

  protected copy(kind: 'phone' | 'email', text: string): void {
    void navigator.clipboard?.writeText(text).then(() => {
      this.copied.set(kind);
      setTimeout(() => this.copied.set(null), 2000);
    });
  }
}
