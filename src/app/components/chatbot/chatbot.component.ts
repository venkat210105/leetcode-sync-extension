import { Component, OnInit, ViewChild, ElementRef, AfterViewChecked } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ChatService } from '../../services/chat.service';
import { Message } from '../../models/message.model';

@Component({
  selector: 'app-chatbot',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './chatbot.component.html',
  styleUrls: ['./chatbot.component.css']
})
export class ChatbotComponent implements OnInit, AfterViewChecked {
  @ViewChild('messageContainer') private messageContainer!: ElementRef;

  messages: Message[] = [];
  userInput: string = '';
  isTyping: boolean = false;
  isChatOpen: boolean = false;

  constructor(private chatService: ChatService) { }

  ngOnInit(): void {
    this.addWelcomeMessage();
  }

  ngAfterViewChecked(): void {
    this.scrollToBottom();
  }

  addWelcomeMessage(): void {
    const welcomeMessage: Message = {
      id: this.generateId(),
      text: 'Hello! I\'m your virtual assistant. How can I help you today?',
      sender: 'bot',
      timestamp: new Date()
    };
    this.messages.push(welcomeMessage);
  }

  toggleChat(): void {
    this.isChatOpen = !this.isChatOpen;
  }

  sendMessage(): void {
    if (!this.userInput.trim()) {
      return;
    }

    // Add user message
    const userMessage: Message = {
      id: this.generateId(),
      text: this.userInput,
      sender: 'user',
      timestamp: new Date()
    };
    this.messages.push(userMessage);

    const messageText = this.userInput;
    this.userInput = '';
    this.isTyping = true;

    // Get bot response
    this.chatService.sendMessage(messageText).subscribe({
      next: (response) => {
        const botMessage: Message = {
          id: this.generateId(),
          text: response.message,
          sender: 'bot',
          timestamp: response.timestamp
        };
        this.messages.push(botMessage);
        this.isTyping = false;
      },
      error: (error) => {
        console.error('Error sending message:', error);
        const errorMessage: Message = {
          id: this.generateId(),
          text: 'Sorry, I encountered an error. Please try again.',
          sender: 'bot',
          timestamp: new Date()
        };
        this.messages.push(errorMessage);
        this.isTyping = false;
      }
    });
  }

  handleKeyPress(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.sendMessage();
    }
  }

  clearChat(): void {
    this.messages = [];
    this.addWelcomeMessage();
  }

  private scrollToBottom(): void {
    try {
      if (this.messageContainer) {
        this.messageContainer.nativeElement.scrollTop =
          this.messageContainer.nativeElement.scrollHeight;
      }
    } catch(err) { }
  }

  private generateId(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }
}
