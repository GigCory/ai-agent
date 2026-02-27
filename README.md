# How to Run

## 1. Install uv

First, make sure you have installed **uv**.  
If you haven't installed it yet, please follow the official guide:

https://docs.astral.sh/uv/guides/install-python/

## 2. Configure Environment Variables

In the current directory, create a file named `.env` and add the following content:


OPENROUTER_API_KEY=xxx

Replace `xxx` with your API key from OpenRouter.

If you are not using OpenRouter, you can modify the code and change the `baseUrl` to your preferred provider.

## 3. Run the Project

After confirming that `uv` is installed successfully, navigate to the project directory and run:

uv run agent.py snake

The program will then start.