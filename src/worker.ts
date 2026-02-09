import { Worker, Queue, FlowProducer } from 'bullmq';


async function pushCompensation(sagaId: string, jobName: string) {
								await redis.rpush(`saga:${sagaId}:stack`, jobName)
}

async function popCompensation(sagaId: string) {
							 return	await redis.rpop(`saga:${sagaId}:stack` )
}


new Worker('order-saga',
																async job => {
																								const { sagaId, orderId } = job.data;

																								try {
																								switch(job.name) {
																																case 'reserve-inventory':
																																								console.log(`Inventory Reserved`)
																																								await pushCompensation(sagaId, 'release-inventory');
																																								await sagaQueue.add('charge-payment', { sagaId, orderId }, 
																																																												{ removeOnComplete: true });
																																break;
																																case 'charge-payment':
																																								console.log(`Payment charged`)
																																								await pushCompensation(sagaId, `refund-payment`)
																																								await sagaQueue.add('create-shipment', { sagaId, orderId }, 
																																																												{ removeOnComplete:  true });
																																break;

																																case 'create-shipment':
																																								console.log(`Creating Shipment`);
																																								await pushCompensation(sagaId, 'cancel-shipment');
																																								throw new Error('Could not complete shipping')
																																								console.log('Saga completed successfully')
																																								break;
																																case 'release-inventory':
																																case 'refund-payment':
																																case 'cancel-shipment':
																																								console.log(`Compensating: ${job.name}`);
																																								break;
																																}
																								} catch(err) {

																																let compensation;
																																while((compensation = await popCompensation(sagaId))) {
																																								await sagaQueue.add(compensation, { sagaId, orderId }, { removeOnComplete: true })
																																}

																																throw err;
																								}
																								
																},
																{
																								connection: redis,
																								concurrency: 1
																}
										);


