let pipedLines: string[] | undefined;

async function readPipedLine(): Promise<string> {
  if (!pipedLines) {
    let data = "";
    process.stdin.setEncoding("utf8");
    for await (const chunk of process.stdin) data += chunk;
    pipedLines = data.split(/\r?\n/);
  }
  return pipedLines.shift() ?? "";
}

export function prompt(
  question: string,
  options: { hidden?: boolean } = {},
): Promise<string> {
  const stdin = process.stdin;
  process.stderr.write(question);
  if (!stdin.isTTY) {
    return readPipedLine().then((line) => {
      process.stderr.write("\n");
      return line;
    });
  }
  return new Promise((resolve) => {
    let input = "";
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding("utf8");
    const onData = (chunk: string) => {
      for (const ch of chunk) {
        if (ch === "\r" || ch === "\n" || ch === "\u0004") {
          stdin.setRawMode(false);
          stdin.pause();
          stdin.off("data", onData);
          process.stderr.write("\n");
          resolve(input);
          return;
        }
        if (ch === "\u0003") {
          stdin.setRawMode(false);
          process.stderr.write("\n");
          process.exit(130);
        }
        if (ch === "\u007f" || ch === "\b") {
          if (input.length > 0 && !options.hidden)
            process.stderr.write("\b \b");
          input = input.slice(0, -1);
        } else {
          input += ch;
          if (!options.hidden) process.stderr.write(ch);
        }
      }
    };
    stdin.on("data", onData);
  });
}
