import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})

export class MeuPerfilService {

  private apiUrl = 'http://localhost:8081/atendimentos/cidadao/meu-perfil';
  private apiUrlFoto = 'http://localhost:8081/cidadaoFoto'

  private http = inject(HttpClient);

  getMeuPerfil(): Observable<any>{
    return this.http.get(`${this.apiUrl}`);

  }

  atualizaMeuPerfil(dados: any): Observable<any>{
    return this.http.put(`${this.apiUrl}`, dados);
  }

  upLoadFoto(file: File): Observable<{ fotoFileId: number}>{
    const formData = new FormData();
    formData.append('fotoFile', file);
    return this.http.post<{ fotoFileId: number}>(`${this.apiUrlFoto}/upload`, formData);
  }

  removerFoto(fotoId: number): Observable<any>{
    return this.http.get(`${this.apiUrlFoto}/remove/${fotoId}`);
  }

  getFotoBlob(fotoId: number): Observable<Blob>{
    return this.http.get(`${this.apiUrlFoto}/${fotoId}`, { responseType: 'blob'});
  }

  alterarSenha(novaSenha: string): Observable<{ ok: boolean }>{
    return this.http.post<{ ok: boolean }>('http://localhost:8081/change-password', { senha: novaSenha });
  }

}
