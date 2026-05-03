import os
from typing import Optional

try:
    from openai import AsyncOpenAI
    HAS_OPENAI = True
except ImportError:
    HAS_OPENAI = False

try:
    import anthropic
    HAS_ANTHROPIC = True
except ImportError:
    HAS_ANTHROPIC = False


LATEX_PROMPT = """You are an expert LaTeX resume writer and career coach.

Generate a complete, professional, ATS-friendly LaTeX resume template perfectly tailored for the job below.

JOB TITLE: {job_title}

JOB DESCRIPTION:
{job_description}

REQUIRED SKILLS: {required_skills}

RULES:
1. Output ONLY the raw LaTeX code — no explanations, no markdown fences, no ```latex blocks.
2. Use the `article` document class with clean, modern formatting.
3. Include these sections IN ORDER: Header (Name, Contact), Professional Summary, Technical Skills, Work Experience (2-3 example positions), Projects (1-2 relevant), Education, Certifications (if relevant to role).
4. Tailor the content specifically to the JOB TITLE and REQUIRED SKILLS — use the right keywords throughout.
5. Use `\\section`, `\\subsection`, itemize, bold, and proper spacing.
6. Include placeholder values in [SQUARE BRACKETS] where user must fill in their own info (e.g. [Your Name], [your.email@example.com], [Company Name], [Year]).
7. Make the experience bullet points use strong action verbs and include % metrics placeholders.
8. The resume must compile cleanly with pdflatex.
9. Use \\usepackage{{geometry}}, \\usepackage{{enumitem}}, \\usepackage{{hyperref}}, \\usepackage{{titlesec}}.
"""


def _get_fallback_latex(job_title: str, required_skills: list) -> str:
    skills_latex = ", ".join(required_skills[:10]) if required_skills else "[Skill1], [Skill2], [Skill3]"
    return r"""
\documentclass[11pt,a4paper]{article}
\usepackage[margin=0.75in]{geometry}
\usepackage{enumitem}
\usepackage{hyperref}
\usepackage{titlesec}
\usepackage{parskip}

\titleformat{\section}{\large\bfseries}{}{0em}{}[\titlerule]
\titlespacing*{\section}{0pt}{8pt}{4pt}

\hypersetup{colorlinks=true,urlcolor=blue,linkcolor=blue}

\begin{document}

%% ── HEADER ──────────────────────────────────────────────────
\begin{center}
    {\LARGE \textbf{[Your Full Name]}} \\[4pt]
    \href{mailto:[your.email@example.com]}{[your.email@example.com]} \quad
    [+91 XXXXX XXXXX] \quad
    \href{https://linkedin.com/in/[yourprofile]}{linkedin.com/in/[yourprofile]} \quad
    \href{https://github.com/[yourgithub]}{github.com/[yourgithub]}
\end{center}

%% ── PROFESSIONAL SUMMARY ────────────────────────────────────
\section{Professional Summary}
Results-driven \textbf{""" + job_title + r"""} with [X] years of experience designing and delivering high-quality software solutions. Proven expertise in """ + skills_latex + r""". Passionate about building scalable systems and collaborating with cross-functional teams to drive product success.

%% ── TECHNICAL SKILLS ────────────────────────────────────────
\section{Technical Skills}
\begin{itemize}[leftmargin=*, noitemsep]
    \item \textbf{Languages \& Frameworks:} """ + skills_latex + r"""
    \item \textbf{Cloud \& DevOps:} [AWS / GCP / Azure], Docker, Kubernetes, CI/CD, Terraform
    \item \textbf{Databases:} PostgreSQL, MongoDB, Redis, [Other DBs]
    \item \textbf{Tools:} Git, Jira, Figma, VS Code, Postman
\end{itemize}

%% ── WORK EXPERIENCE ─────────────────────────────────────────
\section{Work Experience}

\textbf{[Senior/Mid-level] """ + job_title + r"""} \hfill [Month Year] -- Present \\
\textit{[Company Name]} \hfill [City, Country]
\begin{itemize}[leftmargin=*, noitemsep]
    \item Led development of [feature/product], resulting in a \textbf{[X]\%} improvement in [metric]
    \item Architected and deployed [system] using [relevant skills], reducing latency by \textbf{[X]ms}
    \item Collaborated with [team size] engineers to deliver [project] on time and under budget
    \item Mentored [X] junior developers and conducted regular code reviews to maintain quality
\end{itemize}

\vspace{4pt}
\textbf{[Previous Role]} \hfill [Month Year] -- [Month Year] \\
\textit{[Previous Company]} \hfill [City, Country]
\begin{itemize}[leftmargin=*, noitemsep]
    \item Built and maintained [X] microservices handling [X]M+ requests per day
    \item Improved CI/CD pipeline efficiency by \textbf{[X]\%} through automation
    \item Contributed to open-source projects related to [technology], gaining [X] GitHub stars
\end{itemize}

%% ── PROJECTS ────────────────────────────────────────────────
\section{Projects}

\textbf{[Project Name]} \hfill \href{https://github.com/[yourgithub]/[repo]}{GitHub} \\
\textit{[Tech Stack Used]}
\begin{itemize}[leftmargin=*, noitemsep]
    \item Built [brief description] that [achieved outcome] using [relevant tech]
    \item Implemented [key feature] resulting in [X]\% performance gain
\end{itemize}

%% ── EDUCATION ───────────────────────────────────────────────
\section{Education}
\textbf{[Degree] in [Field of Study]} \hfill [Year] \\
\textit{[University Name]} \hfill [City, Country] \\
GPA: [X.X / 4.0] \quad Relevant Coursework: [Course1], [Course2], [Course3]

%% ── CERTIFICATIONS ──────────────────────────────────────────
\section{Certifications}
\begin{itemize}[leftmargin=*, noitemsep]
    \item [Certification Name] -- [Issuing Organization], [Year]
    \item [Certification Name] -- [Issuing Organization], [Year]
\end{itemize}

\end{document}
"""


async def generate_latex_resume(
    job_title: str,
    job_description: str,
    required_skills: list
) -> str:
    """Generate a LaTeX resume using OpenAI or Claude, falling back to a template."""
    openai_key = os.getenv("OPENAI_API_KEY", "")
    anthropic_key = os.getenv("ANTHROPIC_API_KEY", "")

    prompt = LATEX_PROMPT.format(
        job_title=job_title,
        job_description=job_description[:3000],
        required_skills=", ".join(required_skills)
    )

    # Try OpenAI
    if openai_key and openai_key not in ("your-openai-api-key-here", "") and HAS_OPENAI:
        try:
            client = AsyncOpenAI(api_key=openai_key)
            response = await client.chat.completions.create(
                model="gpt-4o-mini",
                messages=[
                    {"role": "system", "content": "You are a LaTeX resume expert. Output only raw LaTeX code, nothing else."},
                    {"role": "user", "content": prompt}
                ],
                temperature=0.3,
                max_tokens=3000,
            )
            latex = response.choices[0].message.content.strip()
            # Strip any accidental markdown fences
            latex = latex.replace("```latex", "").replace("```tex", "").replace("```", "").strip()
            return latex
        except Exception as e:
            print(f"OpenAI error in latex generation: {e}")

    # Try Anthropic
    if anthropic_key and anthropic_key not in ("your-anthropic-api-key-here", "") and HAS_ANTHROPIC:
        try:
            client = anthropic.AsyncAnthropic(api_key=anthropic_key)
            message = await client.messages.create(
                model="claude-3-haiku-20240307",
                max_tokens=3000,
                messages=[{"role": "user", "content": prompt}]
            )
            latex = message.content[0].text.strip()
            latex = latex.replace("```latex", "").replace("```tex", "").replace("```", "").strip()
            return latex
        except Exception as e:
            print(f"Anthropic error in latex generation: {e}")

    # Fallback template
    return _get_fallback_latex(job_title, required_skills)
