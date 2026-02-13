type PQNode<T> = {
  value: T;
  priority: number;
};

export class PriorityQueue<T> {
  private heap: PQNode<T>[] = [];

  private parent(i: number): number {
    return Math.floor((i - 1) / 2);
  }

  private left(i: number): number {
    return 2 * i + 1;
  }

  private right(i: number): number {
    return 2 * i + 2;
  }

  private swap(i: number, j: number): void {
    [this.heap[i], this.heap[j]] = [this.heap[j], this.heap[i]];
  }

  enqueue(value: T, priority: number): void {
    const node: PQNode<T> = { value, priority };
    this.heap.push(node);
    this.bubbleUp();
  }

  private bubbleUp(): void {
    let index = this.heap.length - 1;

    while (index > 0) {
      const parent = this.parent(index);

      if (this.heap[parent].priority <= this.heap[index].priority) break;

      this.swap(parent, index);
      index = parent;
    }
  }

  dequeue(): T | null {
    if (this.heap.length === 0) return null;

    this.swap(0, this.heap.length - 1);
    const min = this.heap.pop()!;
    this.bubbleDown();

    return min.value;
  }

  private bubbleDown(): void {
    let index = 0;

    while (this.left(index) < this.heap.length) {
      let smallest = this.left(index);
      const right = this.right(index);

      if (
        right < this.heap.length &&
        this.heap[right].priority < this.heap[smallest].priority
      ) {
        smallest = right;
      }

      if (this.heap[index].priority <= this.heap[smallest].priority) break;

      this.swap(index, smallest);
      index = smallest;
    }
  }

  peek(): T | null {
    return this.heap.length ? this.heap[0].value : null;
  }

  size(): number {
    return this.heap.length;
  }

  isEmpty(): boolean {
    return this.heap.length === 0;
  }
}

