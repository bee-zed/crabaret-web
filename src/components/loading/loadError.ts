import globalize from '../../lib/globalize';
import toast from '../toast/toast';

import loading from './loading';

/** For a request that failed while the circle was shown: the circle must not stay for good, and the person is told */
export function showLoadError(error: unknown) {
    console.error('could not load', error);
    loading.hide();
    toast(globalize.translate('ErrorDefault'));
}
