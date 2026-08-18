import os
import sys

def search_text(root_dir, query):
    query = query.lower()
    for root, dirs, files in os.walk(root_dir):
        # Exclude common directories
        for d in ["node_modules", "target", ".git", ".mvn", "dist", "venv", "__pycache__", ".gemini", "brain"]:
            if d in dirs:
                dirs.remove(d)
        for file in files:
            if file.endswith((".java", ".ts", ".tsx", ".json", ".py", ".md", ".css", ".html", ".xml")):
                path = os.path.join(root, file)
                try:
                    with open(path, "r", encoding="utf-8", errors="ignore") as f:
                        for line_num, line in enumerate(f, 1):
                            if query in line.lower():
                                print(f"{path}:{line_num}: {line.strip()}")
                except Exception as e:
                    pass

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: python search_workspace.py <query>")
    else:
        search_text(".", sys.argv[1])
