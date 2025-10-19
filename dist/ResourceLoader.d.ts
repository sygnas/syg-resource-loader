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
export declare class ResourceLoader {
    private urls;
    private loadedCount;
    private results;
    private options;
    private eventHandlers;
    constructor(options?: LoaderOptions);
    /**
     * リソースを追加
     * @param url - 読み込むリソースのURL
     * @returns this（メソッドチェーン用）
     */
    add(url: string): this;
    /**
     * 複数のリソースを追加
     * @param urls - 読み込むリソースのURL配列
     * @returns this（メソッドチェーン用）
     */
    addAll(urls: string[]): this;
    /**
     * イベントリスナーを登録
     * @param event - イベント名（'progress' | 'complete' | 'error'）
     * @param callback - コールバック関数
     * @returns this（メソッドチェーン用）
     */
    on(event: 'progress', callback: ProgressCallback): this;
    on(event: 'complete', callback: CompleteCallback): this;
    on(event: 'error', callback: ErrorCallback): this;
    /**
     * イベントリスナーを削除
     * @param event - イベント名
     * @param callback - 削除するコールバック関数（省略時は全て削除）
     * @returns this（メソッドチェーン用）
     */
    off(event: string, callback?: Function): this;
    /**
     * 読み込みを開始
     * @returns 読み込み結果の配列を含むPromise
     */
    load(): Promise<ResourceResult[]>;
    /**
     * 進捗パーセンテージを取得
     * @returns 0-1の範囲の進捗率
     */
    getProgress(): number;
    /**
     * 読み込み済みリソース数を取得
     */
    getLoadedCount(): number;
    /**
     * 総リソース数を取得
     */
    getTotalCount(): number;
    /**
     * ローダーをリセット
     */
    reset(): void;
    /**
     * 個別リソースを読み込み
     */
    private loadResource;
    /**
     * 画像を読み込み
     */
    private loadImage;
    /**
     * XHR経由で画像を読み込み（CORS対応）
     */
    private loadImageViaXHR;
    /**
     * 動画を読み込み
     */
    private loadVideo;
    /**
     * 音声を読み込み
     */
    private loadAudio;
    /**
     * JSONを読み込み
     */
    private loadJSON;
    /**
     * テキストを読み込み
     */
    private loadText;
    /**
     * Blobを読み込み
     */
    private loadBlob;
    /**
     * URLからリソースタイプを判定
     */
    private detectResourceType;
    /**
     * イベントを発火
     */
    private emit;
}
export {};
//# sourceMappingURL=ResourceLoader.d.ts.map