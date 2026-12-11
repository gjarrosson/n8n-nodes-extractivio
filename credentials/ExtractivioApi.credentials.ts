import type {
	IAuthenticateGeneric,
	Icon,
	ICredentialTestRequest,
	ICredentialType,
	INodeProperties,
} from 'n8n-workflow';

export class ExtractivioApi implements ICredentialType {
	name = 'extractivioApi';

	displayName = 'Extractivio API';

	icon: Icon = {
		light: 'file:../nodes/Extractivio/extractivio.svg',
		dark: 'file:../nodes/Extractivio/extractivio.dark.svg',
	};

	documentationUrl = 'https://www.extractivio.com/docs/authentication';

	properties: INodeProperties[] = [
		{
			displayName: 'API Key',
			name: 'apiKey',
			type: 'string',
			typeOptions: { password: true },
			default: '',
			required: true,
			description:
				'Starts with ex_. Create one on your Extractivio account page. The Free plan includes 30 API/MCP pages a month (JSON and CSV, bank and credit-card statements only).',
		},
		{
			displayName: 'Base URL',
			name: 'baseUrl',
			type: 'string',
			default: 'https://www.extractivio.com',
			required: true,
			description:
				"Leave as is. The address without 'www' redirects, and the redirect can drop the API key.",
		},
	];

	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			headers: {
				Authorization: '=Bearer {{$credentials.apiKey}}',
			},
		},
	};

	test: ICredentialTestRequest = {
		request: {
			baseURL: '={{$credentials.baseUrl}}',
			url: '/api/v1/usage',
		},
	};
}
