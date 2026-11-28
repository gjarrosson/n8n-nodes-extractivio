import type {
	IDataObject,
	INodeExecutionData,
	INodeType,
	INodeTypeDescription,
	IPollFunctions,
} from 'n8n-workflow';
import { NodeConnectionTypes } from 'n8n-workflow';

import { extractivioApiRequest } from './GenericFunctions';

export class ExtractivioTrigger implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Extractivio Trigger',
		name: 'extractivioTrigger',
		icon: { light: 'file:extractivio.svg', dark: 'file:extractivio.dark.svg' },
		group: ['trigger'],
		version: 1,
		description:
			'Starts the workflow when a new stored conversion appears, for example from email import',
		subtitle: 'New conversion',
		defaults: {
			name: 'Extractivio Trigger',
		},
		polling: true,
		inputs: [],
		outputs: [NodeConnectionTypes.Main],
		credentials: [{ name: 'extractivioApi', required: true }],
		properties: [
			{
				displayName:
					"Only results kept in your account appear here: statements that arrive by email import (Business plan) and API conversions made with 'Store Result' turned on.",
				name: 'notice',
				type: 'notice',
				default: '',
			},
			{
				displayName: 'Include Transactions',
				name: 'includeTransactions',
				type: 'boolean',
				default: true,
				description: 'Whether to include the transactions of each conversion',
			},
		],
	};

	async poll(this: IPollFunctions): Promise<INodeExecutionData[][] | null> {
		const staticData = this.getWorkflowStaticData('node');
		const includeTransactions = this.getNodeParameter('includeTransactions', true) as boolean;
		const qs: IDataObject = { limit: 100 };
		if (!includeTransactions) qs.summary = true;

		const isManual = this.getMode() === 'manual';
		const since = staticData.lastCreatedAt as string | undefined;
		if (since && !isManual) qs.since = since;
		if (isManual) qs.limit = 1;

		const res = await extractivioApiRequest.call(this, 'GET', '/api/v1/conversions', qs);
		const conversions = (res.conversions as Array<IDataObject & { created_at: string }>) ?? [];

		if (!isManual) {
			if (!since) {
				// First run: remember where we are so only new results trigger the workflow.
				staticData.lastCreatedAt = conversions[0]?.created_at ?? new Date().toISOString();
				return null;
			}
			if (conversions.length) staticData.lastCreatedAt = conversions[0].created_at;
		}

		if (!conversions.length) return null;
		// The API answers newest first; emit oldest first.
		return [this.helpers.returnJsonArray([...conversions].reverse())];
	}
}
