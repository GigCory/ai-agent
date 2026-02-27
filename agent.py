import os
import re
import platform
from string import Template
from dotenv import load_dotenv
from langchain_anthropic import ChatAnthropic
from langchain_core.tools import Tool
from langchain_core.messages import HumanMessage, AIMessage, SystemMessage
from prompt_template import react_system_prompt_template

# Load environment variables from .env file
load_dotenv()


# Define tools
def search_web(query: str) -> str:
    """Search the web for information."""
    return f"Search results for '{query}': [Simulated search results - integrate with actual search API]"


def read_file(file_path: str) -> str:
    """Read contents of a file."""
    try:
        with open(file_path, 'r', encoding='utf-8') as f:
            return f.read()
    except FileNotFoundError:
        return f"Error: File '{file_path}' not found."
    except Exception as e:
        return f"Error reading file: {str(e)}"


def write_file(file_path: str, content: str) -> str:
    """Write content to a file."""
    try:
        with open(file_path, 'w', encoding='utf-8') as f:
            f.write(content)
        return f"Successfully wrote to '{file_path}'"
    except Exception as e:
        return f"Error writing file: {str(e)}"


def execute_python(code: str) -> str:
    """Execute Python code and return the result."""
    try:
        exec_globals = {}
        exec(code, exec_globals)
        return str(exec_globals.get('result', 'Code executed successfully'))
    except Exception as e:
        return f"Error executing code: {str(e)}"


def calculator(expression: str) -> str:
    """Evaluate a mathematical expression."""
    try:
        result = eval(expression, {"__builtins__": {}}, {})
        return str(result)
    except Exception as e:
        return f"Error: {str(e)}"


# Tool registry
TOOLS = {
    "search_web": Tool(
        name="search_web",
        func=search_web,
        description="Search the web for information. Parameters: query (str)"
    ),
    "read_file": Tool(
        name="read_file",
        func=read_file,
        description="Read contents of a file. Parameters: file_path (str)"
    ),
    "write_file": Tool(
        name="write_file",
        func=write_file,
        description="Write content to a file. Parameters: file_path (str), content (str)"
    ),
    "execute_python": Tool(
        name="execute_python",
        func=execute_python,
        description="Execute Python code. Parameters: code (str)"
    ),
    "calculator": Tool(
        name="calculator",
        func=calculator,
        description="Evaluate mathematical expressions. Parameters: expression (str)"
    ),
}


def get_tool_list() -> str:
    """Generate tool list description for the prompt."""
    tool_descriptions = []
    for name, tool in TOOLS.items():
        tool_descriptions.append(f"- {name}: {tool.description}")
    return "\n".join(tool_descriptions)


def get_file_list(directory: str = ".") -> str:
    """Get list of files in the current directory."""
    try:
        files = os.listdir(directory)
        return ", ".join(files) if files else "No files"
    except Exception:
        return "Unable to list files"


def build_system_prompt() -> str:
    """Build the system prompt with environment information."""
    template = Template(react_system_prompt_template)
    return template.substitute(
        tool_list=get_tool_list(),
        operating_system=platform.system(),
        file_list=get_file_list()
    )


def parse_action(response: str) -> tuple[str, str] | None:
    """Parse action from agent response."""
    action_match = re.search(r'<action>(.*?)</action>', response, re.DOTALL)
    if action_match:
        action_content = action_match.group(1).strip()
        # Parse tool_name(parameters)
        func_match = re.match(r'(\w+)\((.*)\)', action_content, re.DOTALL)
        if func_match:
            return func_match.group(1), func_match.group(2)
    return None


def parse_final_answer(response: str) -> str | None:
    """Parse final answer from agent response."""
    answer_match = re.search(r'<final_answer>(.*?)</final_answer>', response, re.DOTALL)
    if answer_match:
        return answer_match.group(1).strip()
    return None


def execute_tool(tool_name: str, params_str: str) -> str:
    """Execute a tool with given parameters."""
    if tool_name not in TOOLS:
        return f"Error: Unknown tool '{tool_name}'"

    tool = TOOLS[tool_name]

    # Parse parameters
    try:
        # Handle different parameter formats
        params_str = params_str.strip()
        if params_str.startswith('"') or params_str.startswith("'"):
            # Single string parameter
            param = params_str.strip('"\'')
            return tool.func(param)
        elif ',' in params_str and '=' not in params_str:
            # Multiple positional parameters
            params = [p.strip().strip('"\'') for p in params_str.split(',')]
            return tool.func(*params)
        elif '=' in params_str:
            # Keyword parameters
            kwargs = {}
            for pair in params_str.split(','):
                key, value = pair.split('=', 1)
                kwargs[key.strip()] = value.strip().strip('"\'')
            return tool.func(**kwargs)
        else:
            return tool.func(params_str)
    except Exception as e:
        return f"Error executing tool: {str(e)}"


class ReActAgent:
    """ReAct Agent using LangChain with custom prompt template."""

    def __init__(self, model_name: str = "claude-sonnet-4-20250514", api_key: str = None, max_iterations: int = 10):
        # Get API key from parameter or environment variable
        api_key = api_key or os.getenv("ANTHROPIC_API_KEY")
        if not api_key:
            raise ValueError(
                "ANTHROPIC_API_KEY not found. Set it one of these ways:\n"
                "  1. export ANTHROPIC_API_KEY='your-api-key'\n"
                "  2. agent = ReActAgent(api_key='your-api-key')"
            )

        self.llm = ChatAnthropic(
            model=model_name,
            temperature=0,
            api_key=api_key
        )
        self.max_iterations = max_iterations
        self.system_prompt = build_system_prompt()

    def run(self, user_input: str) -> str:
        """Run the agent with user input."""
        messages = [
            SystemMessage(content=self.system_prompt),
            HumanMessage(content=user_input)
        ]

        for iteration in range(self.max_iterations):
            # Get LLM response
            response = self.llm.invoke(messages)
            response_text = response.content

            # Check for final answer
            final_answer = parse_final_answer(response_text)
            if final_answer:
                return final_answer

            # Check for action
            action = parse_action(response_text)
            if action:
                tool_name, params = action
                observation = execute_tool(tool_name, params)

                # Add interaction to messages
                messages.append(AIMessage(content=response_text))
                messages.append(HumanMessage(content=f"<observation>{observation}</observation>"))
            else:
                # No valid action or answer found
                return response_text

        return "Max iterations reached without final answer."


def main():
    """Main function to run the agent interactively."""
    print("ReAct Agent initialized. Type 'quit' to exit.\n")

    # Load settings from .env file
    model_name = os.getenv("MODEL_NAME", "claude-sonnet-4-20250514")
    max_iterations = int(os.getenv("MAX_ITERATIONS", "10"))

    agent = ReActAgent(model_name=model_name, max_iterations=max_iterations)

    while True:
        user_input = input("You: ").strip()
        if user_input.lower() in ['quit', 'exit', 'q']:
            print("Goodbye!")
            break
        if not user_input:
            continue

        print("\nAgent: ", end="")
        response = agent.run(user_input)
        print(response)
        print()


if __name__ == "__main__":
    main()
