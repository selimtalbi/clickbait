import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';

// US36
export interface Progression {
  terminees: number;
  total: number;
  pourcentage: number;
}

// US39
export interface ResumeTentative {
  id: number;
  score: number;
  total: number;
  date: string;
  pourcentage: number;
}

export interface CoursResume {
  id: number;
  titre: string;
  duree: number; // minutes
  description: string;
  progression: Progression;
}

export interface SectionCours {
  id: number;
  titre: string;
  contenu: string;
  ordre: number;
  terminee: boolean; // US36
}

export interface CoursDetail extends CoursResume {
  sections: SectionCours[];
  quizDisponible: boolean;
  derniereTentativeId: number | null;
  progression: Progression; // US36
  meilleure: ResumeTentative | null; // US39
  derniere: ResumeTentative | null; // US39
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
  meilleure: ResumeTentative | null; // US39
  derniere: ResumeTentative | null; // US39
  historique: ResumeTentative[]; // US39 : de la plus récente à la plus ancienne
}

// US40
export interface StatistiquesQuiz {
  tentatives: number;
  reussies: number;
  tauxReussite: number | null; // null = « S/O »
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

  // US36
  marquerSection(coursId: number, sectionId: number, terminee: boolean) {
    return this.http.put<{ sectionId: number; terminee: boolean; progression: Progression }>(
      `${this.api}/cours/${coursId}/sections/${sectionId}/terminee`,
      { terminee },
    );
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

  // US40
  statistiques() {
    return this.http.get<StatistiquesQuiz>(`${this.api}/statistiques`);
  }
}
