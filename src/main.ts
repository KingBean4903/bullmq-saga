import dotenv from 'dotenv'
import Fastify from 'fastify';
import { Worker, Queue, FlowProducer } from 'bullmq';
import { Redis } from 'ioredis';
import { PriorityQueue } from './pq.js';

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

const checkoutQueue = 'checkout-queue';

const checkoutFlow = new FlowProducer({ connection: redis });

/* const flow = await checkoutFlow.add({
								name: 'checkout',
								data: { step: 'checkout' },
								queueName: checkoutQueue,
								children: [
																{
																								name: 'confirmation',
																								data: { step: 'confirm' },
																								queueName: checkoutQueue,
																								children: [
																																{ 
																																								name: 'ship', 
																																								data: { step: 'shipment' },
																																								queueName: checkoutQueue,
																																								children: [
																																																{
																																																								name: 'create_order',
																																																								data: { step: 'create_order' },
																																																								queueName: checkoutQueue,
																																																								children: [
																																																																{
																																																																   name: 'payment',
																																																																			data: { step: 'charge_payment' },
																																																																   queueName: checkoutQueue,
																																																																			children: [
																																																																								{
																																																																																name: 'reserve-inventory',
																																																																																queueName: checkoutQueue,
																																																																																data: { step: 'reserve_inventory' },
																																																																																children: [
																																																																																								{							
																																																																																																name: 'validate_cart',
																																																																																																data: { step: 'validate_cart' },
																																																																																																queueName: checkoutQueue,
																																																																																								}
																																																																																]
																																																																								}
																																																																			]
																																																																}
																																																								]
																																																}
																																								]
																																}
																								]
																}
								]
}); */

/*const pq = new PriorityQueue<string>();

pq.enqueue("Email", 3)
pq.enqueue("Payment", 1)
pq.enqueue("Inventory", 2)

function steps() {
								const results = [];

								while(pq.size()) {
																results.push(pq.dequeue())
								}

								return results;
}*/

const qJobs = [ "validate_cart", "reserve_inventory", "process_payment", "email", "shipping" ]; 

const flow = await checkoutFlow.add({
								name: 'checkout',
								data: { step: 'checkout' },
								queueName: checkoutQueue,
								children: qJobs.map((step) => ({
																name:		`${step}`,
																data: { "step" : `${step}` },
																queueName: checkoutQueue
								}))

})

const checkoutWorker = new Worker(checkoutQueue, async job => {

								console.log(`Step: ${job.name}`)

}, { connection: redis });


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

