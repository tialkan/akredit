// exceljs'in kullandığı unzipper, yalnız S3'ten okuma için isteğe bağlı "@aws-sdk/client-s3" paketini arar.
// O yol hiç çağrılmaz; derleme bu boş modüle yönlendirilir (next.config.ts).
export {};
