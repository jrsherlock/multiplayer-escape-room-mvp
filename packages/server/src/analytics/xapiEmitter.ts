// Stub for xAPI analytics — will be connected to LRS in production

export interface XApiStatement {
  actor: { account: { homePage: string; name: string } };
  verb: { id: string; display: { "en-US": string } };
  object: { id: string; definition: { name: { "en-US": string }; type: string } };
  result?: Record<string, unknown>;
  context?: Record<string, unknown>;
  timestamp: string;
}

const statementQueue: XApiStatement[] = [];

export function emitStatement(statement: XApiStatement): void {
  statementQueue.push(statement);
  if (process.env.NODE_ENV === "development") {
    console.log("[xAPI]", statement.verb.display["en-US"], statement.object.definition.name["en-US"]);
  }
}

export function createVerb(id: string, display: string) {
  return {
    id: `http://adlnet.gov/expapi/verbs/${id}`,
    display: { "en-US": display },
  };
}

export function createObject(puzzleId: string, name: string) {
  return {
    id: `https://cybercade.app/puzzles/${puzzleId}`,
    definition: {
      name: { "en-US": name },
      type: "http://curatr3.com/define/type/serious-game",
    },
  };
}

export function getQueueLength(): number {
  return statementQueue.length;
}
