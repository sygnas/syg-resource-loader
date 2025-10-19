/**
 * ResourceLoader - シンプルで軽量なリソースローディングライブラリ
 * 
 * 画像、動画、音声、JSON、テキストファイルなどの読み込みを管理し、
 * 進捗状況をイベントで通知します。
 * 
 * @example
 * const loader = new ResourceLoader();
 * loader.add('/image1.jpg');
 * loader.add('/image2.jpg');
 * loader.on('progress', (percent, url) => console.log(percent));
 * loader.on('complete', (results) => console.log('完了'));
 * await loader.load();
 */

type ResourceType = 'image' | 'video' | 'audio' | 'json' | 'text' | 'blob';

interface LoaderOptions {
  /** XHR経由で画像を読み込む（CORS対応） */
  xhrImages?: boolean;
}

interface ResourceResult {
  url: string;
  data: any;
  type: ResourceType;
  success: boolean;
}

type ProgressCallback = (percent: number, url: string) => void;
type CompleteCallback = (results: ResourceResult[]) => void;
type ErrorCallback = (error: Error, url: string) => void;

export class ResourceLoader {
  private urls: string[] = [];
  private loadedCount: number = 0;
  private results: ResourceResult[] = [];
  private options: LoaderOptions;
  private eventHandlers: Map<string, Function[]> = new Map();

  constructor(options: LoaderOptions = {}) {
    this.options = {
      xhrImages: false,
      ...options
    };
  }

  /**
   * リソースを追加
   * @param url - 読み込むリソースのURL
   * @returns this（メソッドチェーン用）
   */
  add(url: string): this {
    this.urls.push(url);
    return this;
  }

  /**
   * 複数のリソースを追加
   * @param urls - 読み込むリソースのURL配列
   * @returns this（メソッドチェーン用）
   */
  addAll(urls: string[]): this {
    this.urls.push(...urls);
    return this;
  }

  /**
   * イベントリスナーを登録
   * @param event - イベント名（'progress' | 'complete' | 'error'）
   * @param callback - コールバック関数
   * @returns this（メソッドチェーン用）
   */
  on(event: 'progress', callback: ProgressCallback): this;
  on(event: 'complete', callback: CompleteCallback): this;
  on(event: 'error', callback: ErrorCallback): this;
  on(event: string, callback: Function): this {
    if (!this.eventHandlers.has(event)) {
      this.eventHandlers.set(event, []);
    }
    this.eventHandlers.get(event)!.push(callback);
    return this;
  }

  /**
   * イベントリスナーを削除
   * @param event - イベント名
   * @param callback - 削除するコールバック関数（省略時は全て削除）
   * @returns this（メソッドチェーン用）
   */
  off(event: string, callback?: Function): this {
    if (!callback) {
      this.eventHandlers.delete(event);
    } else {
      const handlers = this.eventHandlers.get(event);
      if (handlers) {
        const index = handlers.indexOf(callback);
        if (index > -1) {
          handlers.splice(index, 1);
        }
      }
    }
    return this;
  }

  /**
   * 読み込みを開始
   * @returns 読み込み結果の配列を含むPromise
   */
  async load(): Promise<ResourceResult[]> {
    this.loadedCount = 0;
    this.results = [];

    if (this.urls.length === 0) {
      this.emit('complete', this.results);
      return [];
    }

    const promises = this.urls.map(url => this.loadResource(url));

    try {
      const results = await Promise.allSettled(promises);
      
      results.forEach((result, index) => {
        if (result.status === 'fulfilled') {
          this.results.push(result.value);
        } else {
          this.results.push({
            url: this.urls[index],
            data: null,
            type: 'blob',
            success: false
          });
        }
      });

      this.emit('complete', this.results);
      return this.results;
    } catch (error) {
      this.emit('error', error, '');
      throw error;
    }
  }

  /**
   * 進捗パーセンテージを取得
   * @returns 0-1の範囲の進捗率
   */
  getProgress(): number {
    return this.urls.length > 0 ? this.loadedCount / this.urls.length : 0;
  }

  /**
   * 読み込み済みリソース数を取得
   */
  getLoadedCount(): number {
    return this.loadedCount;
  }

  /**
   * 総リソース数を取得
   */
  getTotalCount(): number {
    return this.urls.length;
  }

  /**
   * ローダーをリセット
   */
  reset(): void {
    this.urls = [];
    this.loadedCount = 0;
    this.results = [];
  }

  /**
   * 個別リソースを読み込み
   */
  private async loadResource(url: string): Promise<ResourceResult> {
    const type = this.detectResourceType(url);

    try {
      let data: any;

      switch (type) {
        case 'image':
          data = await this.loadImage(url);
          break;
        case 'video':
          data = await this.loadVideo(url);
          break;
        case 'audio':
          data = await this.loadAudio(url);
          break;
        case 'json':
          data = await this.loadJSON(url);
          break;
        case 'text':
          data = await this.loadText(url);
          break;
        default:
          data = await this.loadBlob(url);
      }

      this.loadedCount++;
      this.emit('progress', this.getProgress(), url);

      return {
        url,
        data,
        type,
        success: true
      };
    } catch (error) {
      this.loadedCount++;
      this.emit('error', error, url);
      this.emit('progress', this.getProgress(), url);
      
      throw error;
    }
  }

  /**
   * 画像を読み込み
   */
  private loadImage(url: string): Promise<HTMLImageElement> {
    if (this.options.xhrImages) {
      return this.loadImageViaXHR(url);
    }

    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error(`Failed to load image: ${url}`));
      img.src = url;
    });
  }

  /**
   * XHR経由で画像を読み込み（CORS対応）
   */
  private async loadImageViaXHR(url: string): Promise<HTMLImageElement> {
    const blob = await this.loadBlob(url);
    const objectURL = URL.createObjectURL(blob);
    
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(objectURL);
        resolve(img);
      };
      img.onerror = () => {
        URL.revokeObjectURL(objectURL);
        reject(new Error(`Failed to load image: ${url}`));
      };
      img.src = objectURL;
    });
  }

  /**
   * 動画を読み込み
   */
  private loadVideo(url: string): Promise<HTMLVideoElement> {
    return new Promise((resolve, reject) => {
      const video = document.createElement('video');
      video.onloadeddata = () => resolve(video);
      video.onerror = () => reject(new Error(`Failed to load video: ${url}`));
      video.src = url;
      video.load();
    });
  }

  /**
   * 音声を読み込み
   */
  private loadAudio(url: string): Promise<HTMLAudioElement> {
    return new Promise((resolve, reject) => {
      const audio = new Audio();
      audio.onloadeddata = () => resolve(audio);
      audio.onerror = () => reject(new Error(`Failed to load audio: ${url}`));
      audio.src = url;
      audio.load();
    });
  }

  /**
   * JSONを読み込み
   */
  private async loadJSON(url: string): Promise<any> {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Failed to load JSON: ${url}`);
    }
    return response.json();
  }

  /**
   * テキストを読み込み
   */
  private async loadText(url: string): Promise<string> {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Failed to load text: ${url}`);
    }
    return response.text();
  }

  /**
   * Blobを読み込み
   */
  private async loadBlob(url: string): Promise<Blob> {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Failed to load blob: ${url}`);
    }
    return response.blob();
  }

  /**
   * URLからリソースタイプを判定
   */
  private detectResourceType(url: string): ResourceType {
    const ext = url.split('.').pop()?.toLowerCase() || '';
    
    if (['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg', 'bmp'].includes(ext)) {
      return 'image';
    }
    if (['mp4', 'webm', 'ogg', 'mov'].includes(ext)) {
      return 'video';
    }
    if (['mp3', 'wav', 'ogg', 'aac'].includes(ext)) {
      return 'audio';
    }
    if (ext === 'json') {
      return 'json';
    }
    if (['txt', 'md', 'csv'].includes(ext)) {
      return 'text';
    }
    
    return 'blob';
  }

  /**
   * イベントを発火
   */
  private emit(event: string, ...args: any[]): void {
    const handlers = this.eventHandlers.get(event);
    if (handlers) {
      handlers.forEach(handler => handler(...args));
    }
  }
}