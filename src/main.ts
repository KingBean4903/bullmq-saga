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

// const checkoutQueue = 'checkout-queue';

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

/* const qJobs = [ 
								{ name: "start_checkout" , dependency: [
																{ name: "validate_cart", opts: { jobId: 1770984348364 }}, 
																{ name: "check_discounts", opts: { jobId: 17709843483865 }}, 
																]}, 
								{ name: "validate_cart", dependency: [
																{ name: "reserve_inventory", opts: { jobId: 1770984348366 }}, 
								]}, 
								{ name: "reserve_inventory", dependency: [
																{ name: "process_payment", opts: { jobId: 1770984348367 }}, 
								]}, 
								{ 
																name: "process_payment", dependency: [
																{ name: "prepare_shipping", opts: { jobId: 1770984348368 }}, 
								] }, 
								{ name: "prepare_shipping", dependency: [
																{ name: "complete", opts: { jobId: 1770984348369 }}, 
								]}, 
]; 

const flow = await checkoutFlow.add({
								name: 'order_checkout',
								data: { step: 'checkout' },
								queueName: checkoutQueue,
								children: qJobs.map((step) => ({
																name:		`${step.name}`,
																data: { "step" : `${step.name}` },
																queueName: checkoutQueue,
																 jobId: `${step.name}` ,
																children: step["dependency"].map((one) => ({
																								name: `${one.name}`,
																								data: { 'step': `${one.name}` },
																								queueName: checkoutQueue,
																								jobId: `${step.name}` ,
																}))
								}))
}); 

const checkoutWorker = new Worker(checkoutQueue, async job => {

								console.log(`Step: ${job.name}`)

}, { connection: redis }); */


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


// Builder interface
/* class Payment {
								constructor(type, amount) {
																this.type   = type;
																this.amount = amount;
								}
}


class PaymentFlowBuilder {

								constructor(payment) {
																this.payment = payment;
																this.steps = [];
								}

								addValidation() {}
								addAuthorization() {}
								addSettlement() {}
								addNotification() {}

								build() {
																return {
																								payment: this.payment,
																								steps: this.steps,
																								metadata: { flowType: this.payment.type, createdAt: new Date() }
																}
								}

}

// -- Concrete Builder --
class PaybillBuilder extends PaymentFlowBuilder {

								addValidation() {
																this.steps.push(async () => {
																								console.log("Validating Business No + Account No");
																});
								}

								addAuthorization() {
																this.steps.push(async () => {
																								console.log("Checking PIN & Balance");
																});
								}

								addSettlement() { 
																this.steps.push(async () => {
																								console.log("Routing to Paybill ledger");
																})
								}

								addNotification() {
																this.steps.push(async () => {
																								console.log("Sending SMS + Merchant Callback")
																})
								}
} 

// -- Director
function buildFlow(builder) { 
								builder.addValidation();
								builder.addAuthorization();
								builder.addSettlement();
								builder.addNotification();

								return builder.build();
}

// -- Executor
class FlowExecutor {
								async execute(flow) {
																console.log(`Executing workflow for ${flow.metadata.flowType}`)
																for (const step of flow.steps) {
																								await step();
																}
																console.log('Workflow execution complete.\n');
								}
}

(async () => {
								const payment = new Payment("PAYBILL", 1000)
								const builder = new PaybillBuilder(payment);
								const workflow = buildFlow(builder);

								const executor = new FlowExecutor();
								await executor.execute(workflow);
}) */

// Flow Builder
type NodeId = string;

interface FlowNode {
								id: NodeId;
								name: string;
								queue: string;
								data: unknown;
} 

interface ExecutionNode {
								name: string;
								queueName: string;
								data: unknown;
								children?: ExecutionNode[]
} 


class FlowDefinition {
								private nodes = new Map<NodeId, FlowNode>();
								private dependencies = new Map<NodeId, Set<NodeId>>();
								private reverseDeps = new Map<NodeId, Set<NodeId>>();

								addNode(node: FlowNode) {
																if (this.nodes.has(node.id)) {
																								throw new Error(`Node ${node.id} already exists`);
																}

																this.nodes.set(node.id, node);
																this.dependencies.set(node.id, new Set());
																this.reverseDeps.set(node.id, new Set());

																return this;
								}

								dependsOn(nodeId: NodeId, deps: NodeId[]) {
																if (!this.nodes.has(nodeId)) {
																								throw new Error(`Node ${nodeId} not found`);
																}

																for (const dep of deps) { 
																								if (!this.nodes.has(dep)) { 
																																throw new Error(`Dependency ${dep} not found`);
																								}

																this.dependencies.get(nodeId)!.add(dep);
																this.reverseDeps.get(dep)!.add(nodeId);
																}
																 
																 return this;
								}

								getNodes() {
																return this.nodes;
								}

								getDependencies() {
																return this.dependencies;
								}

								getReverseDeps() {
																return this.reverseDeps;
								}
}

function validateNoCycles(flow: FlowDefinition) {
								
								const inDegree = new Map<NodeId, number>();
								const deps = flow.getDependencies();

								for (const [nodeId, nodeDeps] of deps) {
																inDegree.set(nodeId, nodeDeps.size);
								}

								const queue: NodeId[] = [];

								for (const [nodeId, degree] of inDegree) {
																if (degree === 0) queue.push(nodeId);
								}

								let visited = 0;

								while (queue.length) {
																const node = queue.shift();
																visited++;

																const deps = node ? flow.getReverseDeps().get(node) : undefined;
																
																console.log(`Dependencies: ${JSON.stringify(deps)} `)

																if (deps) {
																								for (const dependent of deps) {
																																const deg = inDegree.get(dependent)! - 1;
																																inDegree.set(dependent, deg);
																																if (deg === 0) queue.push(dependent);
																								}
																}
								}

								if (visited !== flow.getNodes().size) {
																throw new Error("Cycles detected in workflow");
								}

}

function buildExecutionTrees(flow: FlowDefinition): ExecutionNode[] {

								validateNoCycles(flow);

								const nodes = flow.getNodes();
								const deps  = flow.getDependencies();
								const reverse = flow.getReverseDeps();

								const roots: NodeId[] = [];

								for (const [id, d] of deps) {
																if (d.size === 0) roots.push(id);
								}

								function expand(nodeId: NodeId): ExecutionNode {
																
																const logical = nodes.get(nodeId)!;

																const executionNode: ExecutionNode = {
																								name: logical.name,
																								queueName: logical.queue,
																								data: logical.data,
																};

																const children = reverse.get(nodeId);
																if (children && children.size > 0) {
																								console.log(`Children ${children}`)
																								executionNode.children= [...children].map(childId => 
																																expand(childId));
																}

																return executionNode;
								}

								return roots.map(rootId => expand(rootId));
}

const flow = new FlowDefinition();

flow
  .addNode({ id: "start", name: "Start Checkout", queue: "checkout", data: {} })
  .addNode({ id: "validate", name: "Validate Cart", queue: "checkout", data: {}, })
  .addNode({ id: "discount", name: "Check Discounts", queue: "checkout", data: {}, })
  .addNode({ id: "reserve", name: "Reserve Inventory", queue: "checkout", data: {}, })
  .addNode({ id: "payment", name: "Process Payment", queue: "checkout", data: {}, })
  .addNode({ id: "shipping", name: "Prepare Shipping", queue: "checkout",  data: {} })
  .addNode({ id: "complete", name: "Complete", queue: "checkout", data: {} });

flow
  .dependsOn("start", ["validate", "discount"])
  .dependsOn("validate", ["reserve"])
  .dependsOn("discount", ["reserve"])
  .dependsOn("reserve", ["payment"])
  .dependsOn("payment", ["shipping"])
  .dependsOn("shipping", ["complete"]);

const executionTrees = buildExecutionTrees(flow);

await checkoutFlow.add(executionTrees[0]);

const checkoutWorker = new Worker('checkout', async job => {
								console.log(`Step: ${job.name}`)
}, { connection: redis }); 
