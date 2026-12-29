export {};

declare global {
  interface FileSystemWritableFileStream {
    write(data: string | Blob | BufferSource): Promise<void>;
    close(): Promise<void>;
  }

  interface FileSystemFileHandle {
    createWritable(): Promise<FileSystemWritableFileStream>;
  }

  interface FileSystemDirectoryHandle {
    name: string;
    getFileHandle(name: string, options?: { create?: boolean }): Promise<FileSystemFileHandle>;
  }

  interface GoogleTokenResponse {
    access_token?: string;
    expires_in?: string | number;
    error?: string;
  }

  interface GoogleTokenClient {
    requestAccessToken(options?: { prompt?: string }): void;
  }

  interface GoogleTokenClientConfig {
    client_id: string;
    scope: string;
    hint?: string;
    callback: (response: GoogleTokenResponse) => void;
    error_callback?: (err: { message?: string; type?: string }) => void;
  }

  interface GoogleNamespace {
    accounts?: {
      oauth2?: {
        initTokenClient(config: GoogleTokenClientConfig): GoogleTokenClient;
        revoke(token: string, done?: () => void): void;
      };
    };
  }

  const google: GoogleNamespace | undefined;

  interface Window {
    google?: GoogleNamespace;
    showDirectoryPicker?: () => Promise<FileSystemDirectoryHandle>;
    SpeechRecognition?: new () => SpeechRecognitionInstance;
    webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
  }

  interface SpeechRecognitionResultItem {
    transcript: string;
  }

  interface SpeechRecognitionResult {
    isFinal: boolean;
    [index: number]: SpeechRecognitionResultItem;
  }

  interface SpeechRecognitionEventLike {
    resultIndex: number;
    results: ArrayLike<SpeechRecognitionResult>;
  }

  interface SpeechRecognitionInstance {
    continuous: boolean;
    interimResults: boolean;
    lang: string;
    onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
    onerror: ((ev: { error: string }) => void) | null;
    onend: (() => void) | null;
    start(): void;
    stop(): void;
  }
}
