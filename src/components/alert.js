import { appRouter } from './router/appRouter';
import dialog from './dialog/dialog';
import globalize from '../lib/globalize';

/**
 * A message with one button. The answer resolves when the button is pressed and rejects, without a reason, when the
 * message is closed another way (Back). It is not an error that nobody asks: most messages are only to be read.
 */
export default function (text, title) {
    const options = typeof text === 'string' ? { title, text } : text;

    // Not an async function: its answer would be another promise than the one handled here
    const answer = appRouter.ready().then(() => {
        options.buttons = [
            {
                name: globalize.translate('ButtonGotIt'),
                id: 'ok',
                type: 'submit'
            }
        ];

        return dialog.show(options);
    });
    answer.catch(reason => {
        if (reason !== undefined) throw reason;
    });

    return answer;
}
