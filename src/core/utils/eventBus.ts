// src/utils/eventBus.ts
import { EventEmitter } from 'events';

// Define the type of data that will be passed with the event
export interface UserCreatedEventPayload {
    userId: string;
}

// Define the event name and its payload interface
interface AppEvents {
    'userCreated': UserCreatedEventPayload;
}

// Define a type that accepts either a synchronous or asynchronous listener return type
type EventListener<T> = (args: T) => void | Promise<void>;

// Custom EventEmitter class to ensure type safety
class TypedEventEmitter extends EventEmitter {
  on<K extends keyof AppEvents>(event: K, listener: EventListener<AppEvents[K]>): this {
    return super.on(event, listener);
  }

  // The 'emit' method remains the same, as it triggers these functions
  emit<K extends keyof AppEvents>(event: K, args: AppEvents[K]): boolean {
    return super.emit(event, args);
  }
}

// Export the single shared instance
export const eventBus = new TypedEventEmitter();
