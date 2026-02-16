import { Injectable } from '@angular/core';
import { Observable, of, delay } from 'rxjs';
import { Message, ChatResponse } from '../models/message.model';

@Injectable({
  providedIn: 'root'
})
export class ChatService {
  private apiUrl = 'http://localhost:8080/api/chat'; // Spring Boot backend URL

  constructor() { }

  // For now, simulate responses. Later we'll connect to Spring Boot
  sendMessage(message: string): Observable<ChatResponse> {
    // Simulate API call with delay
    const responses = [
      "Hello! How can I help you today?",
      "That's interesting! Tell me more.",
      "I'm here to assist you with your queries.",
      "Great question! Let me think about that.",
      "I understand. Is there anything else you'd like to know?"
    ];

    const randomResponse = responses[Math.floor(Math.random() * responses.length)];

    return of({
      message: randomResponse,
      timestamp: new Date()
    }).pipe(delay(500)); // Simulate network delay
  }

  // This will be used when Spring Boot backend is ready
  // sendMessageToBackend(message: string): Observable<ChatResponse> {
  //   return this.http.post<ChatResponse>(this.apiUrl, { message });
  // }
}
