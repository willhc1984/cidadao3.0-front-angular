import { Component, ElementRef, inject, OnInit, signal, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { SweetAlertService } from '../../services/sweet-alert.service';
import { HttpClient } from '@angular/common/http';
import { MeuPerfilService } from '../../services/meu-perfil.service';
import { debounce, debounceTime, distinctUntilChanged, filter, finalize, map, switchMap } from 'rxjs';
import { NgxMaskDirective } from 'ngx-mask';

@Component({
  selector: 'app-perfil',
  imports: [ReactiveFormsModule, NgxMaskDirective],
  templateUrl: './perfil.component.html',
  styleUrl: './perfil.component.scss'
})

export class PerfilComponent implements OnInit{

  @ViewChild('inputNumero') inputNumero!: ElementRef;

  private fb = inject(FormBuilder);
  private router = inject(Router);
  private alert = inject(SweetAlertService);
  private http = inject(HttpClient);
  private perfilService = inject(MeuPerfilService);

  // Guarda o DTO completo retornado em pela API em carregarDados()
  private dadosCompletos: any = {};

  // Signals para controle de tela
  isLoading = signal(false);
  isSalvandoSenha = signal(false);
  cepNaoEncontrado = signal(false);
  fotoPreviewUrl = signal<string | null>(null);
  fotoFileId = signal<number | null>(null);

  ngOnInit(): void {
    this.carregarDados();
    this.configurarBuscaCep();
  }

  // Formulário
  perfilForm: FormGroup = this.fb.group({
    nome: ['', [Validators.required, Validators.minLength(3)]],
    cep: [''],
    logradouro: [''],
    numeroLogradouro: [''],
    complemento: [''],
    bairro: [''],
    cidade: [''],
    siglaUf: [''],
    celular: [''],
    email: [''],
    localDeTrabalho: ['']
  });

  senhaForm: FormGroup = this.fb.group({
    novaSenha: ['', [Validators.required, Validators.minLength(6)]],
    confirmarSenha: ['', [Validators.required]]
  });

  private carregarDados(): void{
    this.isLoading.set(true);

    this.perfilService.getMeuPerfil().pipe(
      finalize(() => this.isLoading.set(false))
    ).subscribe({
      next: (dados) => {
        this.dadosCompletos = dados;
        // emitEvent: false evita disparar a consulta ViaCEP ao carregar dados 
        this.perfilForm.patchValue(dados, { emitEvent: false });
        
        this.fotoFileId.set(dados.fotoFileId || null);
        
        if(dados.fotoFileId?.base64Content){
          const contentType = dados.fotoFile.contentType || 'image/jpeg';
          this.fotoPreviewUrl.set(`data:${contentType};base64,${dados.fotofile.base64Content}`);
        }else{
          this.fotoPreviewUrl.set(null);
        }
      },
      error: (erro) => {
        this.alert.errorModal('Atenção', this.extrairMensagemErro(erro, 'Ocorreu um erro ao salvar seu perfil'));
      }
    });
  }

  salvarPerfil(): void{ 
    if(this.perfilForm.invalid){
      this.perfilForm.markAllAsTouched();
      return;
    }

    this.isLoading.set(true);

    // Mantém todos os campos originais e sobrescreve apenas os editados
    const payload = {
      ...this.dadosCompletos,
      ...this.perfilForm.value,
      fotoFileId: this.fotoFileId()
    };

    this.perfilService.atualizaMeuPerfil(payload).pipe(
      finalize(() => this.isLoading.set(false))
    ).subscribe({
      next: () => {
        this.alert.successModal('Perfil atualizado', 'Seus dados foram salvos.')
      },
      error: (erro) => {
        this.alert.errorModal('Atenção', 'Ocorreu um eror ao salvar seus dados. Tente novamente.')
      }
    });
  }

  alterarSenha(): void{
    if(this.senhaForm.invalid){
      this.senhaForm.markAllAsTouched();
      return;
    }

    const { novaSenha, confirmarSenha } = this.senhaForm.value;
    if(novaSenha != confirmarSenha){
      this.alert.errorModal('Atenção', 'As senhas não conferem.');
      return;
    }

    this.isSalvandoSenha.set(true);

    this.perfilService.alterarSenha(novaSenha).pipe(
      finalize(() => this.isSalvandoSenha.set(false))
      ).subscribe({
        next: () => {
          this.senhaForm.reset();
          this.alert.successModal('Senha alterada!', 'Sua nova senha já esta ativa.')
        },
        error: (erro) => {
          this.alert.errorModal('Atenção', this.extrairMensagemErro(erro, 'Não foi possivel alterar sua senha.'));
        }
      });
  }

  onSelecionarFoto(event: Event){

  }

  onRemoverFoto(){

  }

  configurarBuscaCep(): void {
    const cepControl = this.perfilForm.get('cep');
    if(!cepControl) return;

    cepControl.valueChanges.pipe(
      debounceTime(400),
      distinctUntilChanged(),
      map(cep => (cep ? cep.replace(/\D/g, '') : '')),
      filter(cepLimpo => cepLimpo.length === 8),
      switchMap(cepLimpo => this.http.get<any>(`https://viacep.com.br/ws/${cepLimpo}/json`))      
    ).subscribe({
      next: (dados) => {
        console.log(dados);
        if(!dados.erro){
          this.cepNaoEncontrado.set(false);
          this.preencherEndereco(dados);
        }else{
          this.cepNaoEncontrado.set(true);
          this.limparCamposEndereco();
        }
      },
      error: () => {
        this.cepNaoEncontrado.set(true);
        this.limparCamposEndereco();
      }
    });
  }

  private preencherEndereco(dados: any): void{
    this.perfilForm.patchValue({
      logradouro: dados.logradouro,
      bairro: dados.bairro,
      cidade: dados.localidade,
      siglaUf: dados.uf
    }, { emitEvent: false });

    setTimeout(() => {
      if(this.inputNumero){
        this.inputNumero.nativeElement.focus();
      }
    }, 100);
  }


  private limparCamposEndereco(): void{
    this.perfilForm.patchValue({
      logradouro: '',
      bairro: '',
      cidade: '',
      siglaUf: '',
    }, { emitEvent: false });
  }

  carregarFotoPreview(idFoto: number): void{
    this.perfilService.getFotoBlob(idFoto).subscribe({
      next: (blob) => {
        const objectUrl = URL.createObjectURL(blob);
        this.fotoPreviewUrl.set(objectUrl);
      },
      error: () => this.fotoPreviewUrl.set(null)
    });
  }

  private extrairMensagemErro(erro: any, fallback: string): string {
    return erro.error?.message || erro.error?.detail || fallback;
  }

  cancelar(): void {
    this.router.navigate(['/home']);
  }

}
