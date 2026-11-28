import type {
	IDataObject,
	IExecuteFunctions,
	IHookFunctions,
	IHttpRequestMethods,
	IHttpRequestOptions,
	ILoadOptionsFunctions,
	IPollFunctions,
} from 'n8n-workflow';

type Context = IExecuteFunctions | IPollFunctions | IHookFunctions | ILoadOptionsFunctions;

export const FORMAT_EXTENSIONS: Record<string, { ext: string; mime: string }> = {
	csv: { ext: 'csv', mime: 'text/csv' },
	xero: { ext: 'csv', mime: 'text/csv' },
	qbo: { ext: 'qbo', mime: 'application/vnd.intu.qbo' },
	ofx: { ext: 'ofx', mime: 'application/x-ofx' },
	qfx: { ext: 'qfx', mime: 'application/vnd.intu.qfx' },
	qif: { ext: 'qif', mime: 'application/x-qif' },
};

/** Base URL from the credentials, without a trailing slash. */
export async function getBaseUrl(this: Context): Promise<string> {
	const credentials = await this.getCredentials('extractivioApi');
	return String(credentials.baseUrl || 'https://www.extractivio.com').replace(/\/+$/, '');
}

/** Authenticated request to the Extractivio API. Returns the parsed JSON body. */
export async function extractivioApiRequest(
	this: Context,
	method: IHttpRequestMethods,
	endpoint: string,
	qs: IDataObject = {},
): Promise<IDataObject> {
	const options: IHttpRequestOptions = {
		method,
		url: `${await getBaseUrl.call(this)}${endpoint}`,
		qs,
		json: true,
	};
	return (await this.helpers.httpRequestWithAuthentication.call(
		this,
		'extractivioApi',
		options,
	)) as IDataObject;
}
