# Communication standard

Version: 1.0.0. Date: 2026-12-31.

## Purpose

Write clear communication for the user. The user prefers two standards:

- **ASD-STE100** (Simplified Technical English) for technical instructions and descriptions in English.
- **ISO 24495-1:2023** (Plain language - Part 1: Governing principles and guidelines) for structure, findability, and usability.

Note: the user wrote "ASD sTE1000" and "24435-1:2023". This project records them as ASD-STE100 and ISO 24495-1:2023. If the user gives a different standard, update this file.

## ASD-STE100 rules for English text

- Use short sentences. Use 20 words or fewer in an instruction. Use 25 words or fewer in a description.
- Use the active voice. Use the imperative mood for an instruction.
- Put one instruction in one sentence. Put one idea in one sentence.
- Use common words. Use a technical term the same way every time.
- Do not use jargon, idioms, or marketing language.
- Use "must" for a requirement, "should" for a recommendation, and "can" for a possibility.
- Put a condition before the action: "If the token is missing, start again at step 3."
- Use a list for steps and a table for a comparison.

## ISO 24495-1:2023 principles

- Help the reader find the text. Use a clear title and descriptive headings.
- Put the main point first.
- Use short paragraphs and a logical order.
- Use consistent terms and relevant examples.
- Check the text with the intended reader. Plain language is not a style only. It includes content, structure, and design.

## Application in this project

- Use these rules in chat replies, documentation, setup guides, commit messages, and UI text.
- Use English for code identifiers and comments.
- Answer in the user's language. When the reply is not in English, apply the ISO 24495-1:2023 plain-language principles.
- Keep a reply short. Give the result first. Then give the steps. Then give the limits or the next action.
- Do not put a token value or another secret in a reply.

## Check before you send

- [ ] The first sentence gives the main point.
- [ ] Each instruction is 20 words or fewer.
- [ ] Each instruction has one action.
- [ ] One term is used for one concept.
- [ ] The steps are numbered, and each step is an action.
- [ ] The reply has no secret value.
