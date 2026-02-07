"use client";
import React from "react";

interface QuizQuestionProps {
  question: string;
  options: string[];
  selected?: string;
  onSelect: (option: string) => void;
}

export const QuizQuestion: React.FC<QuizQuestionProps> = ({ question, options, selected, onSelect }) => {
  return (
    <div className="mb-6 p-4 border rounded-2xl shadow-sm bg-white">
      <h2 className="font-semibold mb-2 text-lg">{question}</h2>
      <div className="flex flex-col gap-2">
        {options.map((opt, idx) => (
          <button
            key={idx}
            onClick={() => onSelect(opt)}
            className={`px-4 py-2 rounded-xl border ${
              selected === opt ? "bg-blue-500 text-white" : "bg-gray-100 hover:bg-gray-200"
            }`}
            aria-label={`Pilih jawaban ${opt}`} // ✅ untuk menghindari error "Buttons must have discernible text"
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  );
};
