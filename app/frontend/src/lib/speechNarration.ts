interface SpeechOptions {
  voice?: SpeechSynthesisVoice | null;
  rate?: number;
  pitch?: number;
  onComplete?: () => void;
  onError?: (error?: SpeechSynthesisErrorEvent) => void;
}

export class SpeechNarrationQueue {
  private activeUtterance: SpeechSynthesisUtterance | null = null;

  play(text: string, options: SpeechOptions = {}): void {
    this.cancel();
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      options.onError?.();
      return;
    }

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.voice = options.voice || null;
    utterance.rate = options.rate || 1;
    utterance.pitch = options.pitch || 1;
    utterance.onend = () => {
      this.activeUtterance = null;
      options.onComplete?.();
    };
    utterance.onerror = (error) => {
      this.activeUtterance = null;
      options.onError?.(error);
    };
    this.activeUtterance = utterance;
    window.speechSynthesis.speak(utterance);
  }

  cancel(): void {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    this.activeUtterance = null;
  }
}
