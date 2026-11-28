import type {
	IDataObject,
	JsonObject,
	IExecuteFunctions,
	IHttpRequestOptions,
	INodeExecutionData,
	INodeType,
	INodeTypeDescription,
} from 'n8n-workflow';
import { NodeApiError, NodeConnectionTypes, NodeOperationError } from 'n8n-workflow';

import { extractivioApiRequest, FORMAT_EXTENSIONS, getBaseUrl } from './GenericFunctions';

const showConvert = { resource: ['statement'], operation: ['convert'] };
const showList = { resource: ['conversion'], operation: ['getAll'] };

export class Extractivio implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Extractivio',
		name: 'extractivio',
		icon: { light: 'file:extractivio.svg', dark: 'file:extractivio.dark.svg' },
		group: ['transform'],
		version: 1,
		subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
		description:
			'Convert PDF bank and credit card statements into transactions and accounting files',
		defaults: {
			name: 'Extractivio',
		},
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		usableAsTool: true,
		credentials: [{ name: 'extractivioApi', required: true }],
		properties: [
			{
				displayName: 'Resource',
				name: 'resource',
				type: 'options',
				noDataExpression: true,
				options: [
					{ name: 'Conversion', value: 'conversion' },
					{ name: 'Statement', value: 'statement' },
					{ name: 'Usage', value: 'usage' },
				],
				default: 'statement',
			},

			// ---------------------------------------------------------------- statement
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['statement'] } },
				options: [
					{
						name: 'Convert',
						value: 'convert',
						action: 'Convert statement',
						description: 'Convert a PDF statement into transactions or an accounting file',
					},
				],
				default: 'convert',
			},
			{
				displayName: 'Input',
				name: 'inputType',
				type: 'options',
				displayOptions: { show: showConvert },
				options: [
					{ name: 'Binary File', value: 'binary', description: 'A PDF from a previous node' },
					{ name: 'File URL', value: 'url', description: 'A public https link to a PDF' },
				],
				default: 'binary',
			},
			{
				displayName: 'Input Binary Field',
				name: 'binaryPropertyName',
				type: 'string',
				default: 'data',
				required: true,
				displayOptions: { show: { ...showConvert, inputType: ['binary'] } },
				description: 'Name of the binary property that holds the PDF',
			},
			{
				displayName: 'File URL',
				name: 'fileUrl',
				type: 'string',
				default: '',
				required: true,
				placeholder: 'e.g. https://example.com/statement.pdf',
				displayOptions: { show: { ...showConvert, inputType: ['url'] } },
				description:
					'Public https link. Links that need a login fail, so use a pre-signed or public link.',
			},
			{
				displayName: 'Format',
				name: 'format',
				type: 'options',
				displayOptions: { show: showConvert },
				options: [
					{ name: 'CSV', value: 'csv' },
					{ name: 'JSON (Transactions)', value: 'json' },
					{ name: 'OFX', value: 'ofx' },
					{ name: 'QBO (QuickBooks)', value: 'qbo' },
					{ name: 'QFX (Quicken)', value: 'qfx' },
					{ name: 'QIF', value: 'qif' },
					{ name: 'Xero CSV', value: 'xero' },
				],
				default: 'json',
				description:
					'JSON returns transactions as data. Every other format returns the file as binary data. QBO, QFX, OFX, QIF and Xero need a Pro or Business plan.',
			},
			{
				displayName: 'Output',
				name: 'output',
				type: 'options',
				displayOptions: { show: { ...showConvert, format: ['json'] } },
				options: [
					{ name: 'One Item per Transaction', value: 'transactions' },
					{ name: 'One Item per Statement', value: 'statement' },
				],
				default: 'transactions',
			},
			{
				displayName: 'Output Binary Field',
				name: 'outputBinaryPropertyName',
				type: 'string',
				default: 'data',
				displayOptions: {
					show: showConvert,
					hide: { format: ['json'] },
				},
				description: 'Name of the binary property that receives the converted file',
			},
			{
				displayName: 'Options',
				name: 'options',
				type: 'collection',
				placeholder: 'Add Option',
				default: {},
				displayOptions: { show: showConvert },
				options: [
					{
						displayName: 'Bank',
						name: 'bank',
						type: 'string',
						default: '',
						placeholder: 'e.g. chase',
						description: "Bank slug that forces that bank's parsing rules. Detected when empty.",
					},
					{
						displayName: 'Date Order',
						name: 'dateOrder',
						type: 'options',
						options: [
							{ name: 'Auto', value: '' },
							{ name: 'Day First (31/12)', value: 'dmy' },
							{ name: 'Month First (12/31)', value: 'mdy' },
						],
						default: '',
						description:
							'How to read ambiguous dates such as 03/04. Use Month First for United States statements.',
					},
					{
						displayName: 'File Name',
						name: 'filename',
						type: 'string',
						default: '',
						placeholder: 'e.g. statement.pdf',
						description:
							'Name used for stored results and downloaded files. Defaults to the input file name.',
					},
					{
						displayName: 'Store Result',
						name: 'store',
						type: 'boolean',
						default: false,
						description:
							"Whether to keep the result in your Extractivio account for up to 30 days so it shows in 'Get Many' conversions",
					},
				],
			},

			// ------------------------------------------------------------- conversion
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['conversion'] } },
				options: [
					{
						name: 'Get Many',
						value: 'getAll',
						action: 'Get many conversions',
						description: 'Retrieve stored conversions, newest first',
					},
				],
				default: 'getAll',
			},
			{
				displayName: 'Limit',
				name: 'limit',
				type: 'number',
				typeOptions: { minValue: 1, maxValue: 100 },
				default: 50,
				displayOptions: { show: showList },
				description: 'Max number of results to return',
			},
			{
				displayName: 'Options',
				name: 'listOptions',
				type: 'collection',
				placeholder: 'Add Option',
				default: {},
				displayOptions: { show: showList },
				options: [
					{
						displayName: 'Since',
						name: 'since',
						type: 'dateTime',
						default: '',
						description: 'Only return conversions created after this time',
					},
					{
						displayName: 'Summary Only',
						name: 'summary',
						type: 'boolean',
						default: false,
						description: 'Whether to leave out the transactions',
					},
				],
			},

			// ------------------------------------------------------------------ usage
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['usage'] } },
				options: [
					{
						name: 'Get',
						value: 'get',
						action: 'Get usage',
						description: 'Retrieve the pages used this month and the plan quota',
					},
				],
				default: 'get',
			},
		],
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const returnData: INodeExecutionData[] = [];
		const resource = this.getNodeParameter('resource', 0) as string;
		const operation = this.getNodeParameter('operation', 0) as string;

		for (let i = 0; i < items.length; i++) {
			try {
				if (resource === 'usage') {
					const usage = await extractivioApiRequest.call(this, 'GET', '/api/v1/usage');
					returnData.push({ json: usage, pairedItem: { item: i } });
				} else if (resource === 'conversion') {
					const limit = this.getNodeParameter('limit', i) as number;
					const opts = this.getNodeParameter('listOptions', i) as IDataObject;
					const qs: IDataObject = { limit };
					if (opts.since) qs.since = new Date(opts.since as string).toISOString();
					if (opts.summary) qs.summary = true;
					const res = await extractivioApiRequest.call(this, 'GET', '/api/v1/conversions', qs);
					for (const c of (res.conversions as IDataObject[]) ?? []) {
						returnData.push({ json: c, pairedItem: { item: i } });
					}
				} else if (resource === 'statement' && operation === 'convert') {
					returnData.push(...(await convertStatement.call(this, i, items[i])));
				} else {
					throw new NodeOperationError(
						this.getNode(),
						`The operation '${operation}' is not supported for resource '${resource}'`,
						{ itemIndex: i },
					);
				}
			} catch (error) {
				if (this.continueOnFail()) {
					returnData.push({
						json: { error: (error as Error).message },
						pairedItem: { item: i },
					});
					continue;
				}
				throw new NodeApiError(this.getNode(), error as JsonObject, { itemIndex: i });
			}
		}
		return [returnData];
	}
}

async function convertStatement(
	this: IExecuteFunctions,
	i: number,
	item: INodeExecutionData,
): Promise<INodeExecutionData[]> {
	const inputType = this.getNodeParameter('inputType', i) as string;
	const format = this.getNodeParameter('format', i) as string;
	const opts = this.getNodeParameter('options', i) as IDataObject;

	const qs: IDataObject = {};
	if (format !== 'json') qs.format = format;
	if (opts.dateOrder) qs.date_order = opts.dateOrder;
	if (opts.bank) qs.bank = opts.bank;
	if (opts.store) qs.store = true;

	// The raw response is read as text or bytes, so nothing is parsed on the way in.
	const request: IHttpRequestOptions = {
		method: 'POST',
		url: `${await getBaseUrl.call(this)}/api/v1/convert`,
		qs,
		json: false,
		returnFullResponse: true,
	};

	let filename = (opts.filename as string) || '';
	if (inputType === 'url') {
		const body: IDataObject = { file_url: this.getNodeParameter('fileUrl', i) as string };
		if (filename) body.filename = filename;
		request.body = JSON.stringify(body);
		request.headers = { 'content-type': 'application/json' };
	} else {
		const prop = this.getNodeParameter('binaryPropertyName', i) as string;
		const meta = this.helpers.assertBinaryData(i, prop);
		filename = filename || meta.fileName || '';
		request.body = await this.helpers.getBinaryDataBuffer(i, prop);
		request.headers = { 'content-type': 'application/pdf' };
	}

	if (format === 'json') {
		const res = (await this.helpers.httpRequestWithAuthentication.call(
			this,
			'extractivioApi',
			request,
		)) as { body: string | IDataObject; headers: IDataObject };
		const data = (typeof res.body === 'string' ? JSON.parse(res.body) : res.body) as IDataObject & {
			transactions: IDataObject[];
		};
		if (filename) data.filename = filename;

		if (this.getNodeParameter('output', i) === 'statement') {
			return [{ json: { ...data, ...pagesFromHeaders(res.headers) }, pairedItem: { item: i } }];
		}
		return (data.transactions ?? []).map((t) => ({
			json: { ...t, filename: data.filename, currency: data.currency },
			pairedItem: { item: i },
		}));
	}

	// Any other format returns the file itself.
	request.encoding = 'arraybuffer';
	const res = (await this.helpers.httpRequestWithAuthentication.call(
		this,
		'extractivioApi',
		request,
	)) as { body: ArrayBuffer | Buffer; headers: IDataObject };
	const info = FORMAT_EXTENSIONS[format];
	const disposition = String(res.headers['content-disposition'] ?? '');
	const fromHeader = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(disposition)?.[1];
	const outName =
		(fromHeader && decodeURIComponent(fromHeader)) ||
		`${(filename || 'statement').replace(/\.pdf$/i, '')}.${info.ext}`;
	const outProp = this.getNodeParameter('outputBinaryPropertyName', i) as string;
	const binary = await this.helpers.prepareBinaryData(
		Buffer.from(res.body as ArrayBuffer),
		outName,
		info.mime,
	);
	return [
		{
			json: { filename: outName, format, ...pagesFromHeaders(res.headers) },
			binary: { ...(item.binary ?? {}), [outProp]: binary },
			pairedItem: { item: i },
		},
	];
}

function pagesFromHeaders(headers: IDataObject): IDataObject {
	const out: IDataObject = {};
	const map: Record<string, string> = {
		'x-pages': 'pagesCharged',
		'x-pages-used': 'pagesUsed',
		'x-pages-included': 'pagesIncluded',
	};
	for (const [header, key] of Object.entries(map)) {
		const value = Number(headers[header]);
		if (headers[header] !== undefined && !Number.isNaN(value)) out[key] = value;
	}
	return out;
}
