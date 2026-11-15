import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';

export interface CoursResume {
  id: number;
  titre: string;
  duree: number; // minutes
  description: string;
}

export interface SectionCours {
  id: number;
  titre: string;
  contenu: string;
  ordre: number;
}

export interface CoursDetail extends CoursResume {
  sections: SectionCours[];
  quizDisponible: boolean;
  derniereTentativeId: number | null;
}

export interface QuestionQuiz {
  id: number;
  enonce: string;
  options: string[];
}

export interface Quiz {
  id: number;
  titre: string;
  questions: QuestionQuiz[];
}

export interface QuestionRatee {
  questionId: number;
  enonce: string;
  options: string[];
  choix: number | null;
  bonneReponse: number;
}

export interface ResultatQuiz {
  id: number;
  coursId: number;
  score: number;
  total: number;
  pourcentage: number;
  date: string;
  ratees: QuestionRatee[];
}
export interface TentativeResume {
  id: number;
  score: number;
  total: number;
  date: string;
  quiz: { titre: string; coursId: number };
}

@Injectable({ providedIn: 'root' })
export class FormationService {
  private http = inject(HttpClient);
  private api = 'http://localhost:3000/api/formation';

  // US35
  listerCours() {
    return this.http.get<CoursResume[]>(`${this.api}/cours`);
  }
  obtenirCours(id: number) {
    return this.http.get<CoursDetail>(`${this.api}/cours/${id}`);
  }

  // US37
  obtenirQuiz(coursId: number) {
    return this.http.get<Quiz>(`${this.api}/cours/${coursId}/quiz`);
  }
  soumettreQuiz(coursId: number, reponses: { questionId: number; choix: number }[]) {
    return this.http.post<ResultatQuiz>(`${this.api}/cours/${coursId}/quiz/tentatives`, { reponses });
  }

  // US38
  obtenirResultat(tentativeId: number) {
    return this.http.get<ResultatQuiz>(`${this.api}/tentatives/${tentativeId}`);
  }
  // US38 : liste de mes tentatives
  mesTentatives() {
    return this.http.get<TentativeResume[]>(`${this.api}/tentatives`);
  }
}
