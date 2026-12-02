import { Routes } from '@angular/router';
import { AdminLayoutComponent } from './layout/admin-layout/admin-layout.component';
import { authGuard } from './guards/auth.guard';

export const routes: Routes = [
    // Rota publica de Login
    {
        path: 'login',
        loadComponent: () => import('./pages/login/login.component').then(m => m.LoginComponent)
    },
    {
        path: 'pre-cadastro',
        loadComponent: () => import('./pages/pre-cadastro/pre-cadastro.component').then(m => m.PreCadastroComponent)
    },
    {
        path: '',
        component: AdminLayoutComponent,
        canActivate: [authGuard],
        children: [
            {
                path: '',
                redirectTo: 'home',
                pathMatch: 'full'
            },
            {
                path: 'home',
                loadComponent: () => import('./pages/home/home.component').then(m => m.HomeComponent)
            },
            {
                path: 'meus-atendimentos',
                loadComponent: () => import('./pages/meus-atendimentos/meus-atendimentos.component').then(m => m.MeusAtendimentosComponent)
            },
            {
                path: 'meus-atendimentos/:id',
                loadComponent: () => import('./pages/meus-atendimentos-detalhes/meus-atendimentos-detalhes.component').then(m => m.MeusAtendimentosDetalhesComponent)
            },
            {
                path: 'meu-perfil',
                loadComponent: () => import('./pages/perfil/perfil.component').then(m => m.PerfilComponent)
            }
        ]
    }
];
