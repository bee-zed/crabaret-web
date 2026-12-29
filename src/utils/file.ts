/**
 * Reads and returns the file encoded in base64
 */
export function readFileAsBase64(file: File): Promise<string> {
    return new Promise(function (resolve, reject) {
        const reader = new FileReader();
        reader.onload = e => {
            // Split by a comma to remove the url: prefix
            const data = (e.target?.result as string)?.split?.(',')[1];
            resolve(data);
        };
        reader.onabort = e => {
            reject(e.target?.error);
        };
        reader.onerror = e => {
            reject(e.target?.error);
        };
        reader.readAsDataURL(file);
    });
}

/**
 * Reads and returns the file in text format
 */
export function readFileAsText(file: File): Promise<string> {
    return new Promise(function (resolve, reject) {
        const reader = new FileReader();
        reader.onload = e => {
            const data = e.target?.result as string;
            resolve(data);
        };
        reader.onabort = e => {
            reject(e.target?.error);
        };
        reader.onerror = e => {
            reject(e.target?.error);
        };
        reader.readAsText(file);
    });
}

/** Gets a human readable string representing a file size in bytes */
export function getReadableSize(value: number, precision = 1) {
    let d = Math.log(value) / Math.log(1024) | 0;

    return (value / Math.pow(1024, d)).toFixed(precision)
        + ' ' + (d ? 'KMGTPEZY'[--d] + 'iB' : 'Bytes');
}

/** The longest side, in pixels, of a profile picture that is sent to the server */
const PROFILE_PICTURE_SIDE = 512;

/**
 * Makes a small copy of a photo, for use as a profile picture. A photo from a phone is several
 * megabytes and may say where it was taken; the copy is small, stands upright and holds nothing
 * but the picture.
 * Returns the file as it is where the browser cannot do this, and for GIFs, which may move.
 */
export async function shrinkPicture(file: File, side = PROFILE_PICTURE_SIDE): Promise<File> {
    if (file.type === 'image/gif' || typeof createImageBitmap !== 'function') {
        return file;
    }

    try {
        // eslint-disable-next-line compat/compat -- asked for above; an older browser sends the file as it is
        const picture = await createImageBitmap(file, { imageOrientation: 'from-image' });
        const scale = Math.min(1, side / Math.max(picture.width, picture.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(picture.width * scale));
        canvas.height = Math.max(1, Math.round(picture.height * scale));
        const context = canvas.getContext('2d');
        if (!context) {
            picture.close();
            return file;
        }
        context.drawImage(picture, 0, 0, canvas.width, canvas.height);
        picture.close();

        // JPEG has no see-through parts, so only a JPEG stays one
        const type = file.type === 'image/jpeg' ? 'image/jpeg' : 'image/png';
        const blob = await new Promise<Blob | null>(resolve => {
            canvas.toBlob(resolve, type, 0.9);
        });
        return blob ? new File([blob], file.name, { type }) : file;
    } catch (err) {
        console.warn('[shrinkPicture] the picture is sent as it is', err);
        return file;
    }
}
