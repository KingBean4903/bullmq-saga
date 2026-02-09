import dotenv from 'dotenv'
import Fastify from 'fastify';
import { Worker, Queue, FlowProducer } from 'bullmq';
import { Redis } from 'ioredis';

dotenv.config()
const app = Fastify();

const redis_url = process.env.REDIS_URL as string;

const redis = new Redis({
																host: 'redis',
																port: 6379,
																maxRetriesPerRequest: null
});

redis.on('error', (err) => {
								console.error('Redis connection error:', err)
})

const myQueue = new Queue('orders', { connection: redis });

async function addJobs() {
								await myQueue.add('inventory', { orderId: 'ORD-1223' }, 
																										{removeOnComplete: true, removeOnFail: true  })
								await myQueue.add('payment', { orderId: 'ORD-1223' },
																										{ removeOnComplete: true, removeOnFail: true   })
								await myQueue.add('shipping', { orderId: 'ORD-1223' }, {
																removeOnComplete: true, removeOnFail: true  
								})
}

await addJobs();

/* const worker = new Worker(
								'orders',
								async (job: any) =>  { 
																console.log(`Worker data ${job.data}`);
								}, { connection: redis })

worker.on('completed', (job: any ) => {
								console.log(`${job.id} has completed`)
});

worker.on('failed', (job: any , err: any) => {
								console.log(`${job.id} has failed with ${err.message}`)
}); */

/* const flowProducer = new FlowProducer({ connection: redis });

const flow = await flowProducer.add({

								name: 'renovate-interior',
								queueName: 'renovate',
								children: [
																{ name: 'paint', data: { place: 'ceiling' }, queueName: 'steps'},
																{ name: 'paint', data: { place: 'walls' }, queueName: 'steps'},
																{ name: 'fix', data: { place: 'floor'}, queueName: 'steps'}
								],
});

const stepsWorker = new Worker('steps', async job => {

								console.log(`Step: ${job.name}`)

								if (job.name === 'paint') {
																return 2500;
								} else if(job.name === 'fix') {
																return 1750;
								}
}, { connection: redis })

const renovateWorker = new Worker('renovate', async job => {

								const childrenValues = await job.getChildrenValues();

								const totalCosts = Object.values(childrenValues).reduce(
																(prev, cur) => prev + cur, 0,);
								
								console.log(`Renovate total: ${totalCosts}`)
}, {  connection: redis  }) */

const sagaQueue = new Queue('order-saga', { connection: redis });

async function pushCompensation(sagaId: string, jobName: string) {
								await redis.rpush(`saga:${sagaId}:stack`, jobName)
}

async function popCompensation(sagaId: string) {
							 return	await redis.rpop(`saga:${sagaId}:stack` )
}

await sagaQueue.add('reserve-inventory', {
																sagaId: 'saga-123',
																orderId: 'ORDER-123',
																compensationStack: []
});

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
