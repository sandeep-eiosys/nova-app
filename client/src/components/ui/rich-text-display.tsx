import React from 'react';

interface RichTextDisplayProps {
  content: string;
  className?: string;
  compact?: boolean;
}

// Utility function to strip HTML tags for compact display
const stripHtmlTags = (html: string): string => {
  if (!html) return '';
  const doc = new DOMParser().parseFromString(html, 'text/html');
  return doc.body.textContent || '';
};

export function RichTextDisplay({ content, className = "", compact = false }: RichTextDisplayProps) {
  if (!content) return null;

  if (compact) {
    // For compact display, show plain text only
    const plainText = stripHtmlTags(content);
    return (
      <div className={`text-sm text-gray-600 ${className}`}>
        {plainText.length > 100 ? `${plainText.substring(0, 100)}...` : plainText}
      </div>
    );
  }

  // For full display, render HTML content with proper styling
  return (
    <div 
      className={`prose prose-sm max-w-none text-gray-700 ${className}`}
      dangerouslySetInnerHTML={{ __html: content }}
      style={{
        // Ensure formatting is visible
        fontSize: 'inherit',
        lineHeight: 'inherit'
      }}
    />
  );
}