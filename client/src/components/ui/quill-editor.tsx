import { forwardRef } from 'react';
import ReactQuill from 'react-quill';
import { Label } from '@/components/ui/label';

interface QuillEditorProps {
  id?: string;
  label?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  height?: number;
  className?: string;
}

// Custom toolbar configuration
const modules = {
  toolbar: [
    [{ 'header': [1, 2, 3, false] }],
    ['bold', 'italic', 'underline', 'strike'],
    [{ 'list': 'ordered'}, { 'list': 'bullet' }],
    ['blockquote', 'code-block'],
    ['link'],
    ['clean']
  ],
};

const formats = [
  'header',
  'bold', 'italic', 'underline', 'strike',
  'list', 'bullet',
  'blockquote', 'code-block',
  'link'
];

export const QuillEditor = forwardRef<ReactQuill, QuillEditorProps>(
  ({ id, label, value, onChange, placeholder = "Start typing...", height = 200, className = "" }, ref) => {
    return (
      <div className={`space-y-2 ${className}`}>
        {label && (
          <Label htmlFor={id} className="text-sm font-medium text-gray-700">
            {label}
          </Label>
        )}
        <div className="quill-editor-wrapper mb-6">
          <ReactQuill
            ref={ref}
            theme="snow"
            value={value}
            onChange={onChange}
            placeholder={placeholder}
            modules={modules}
            formats={formats}
            style={{ height: `${height}px` }}
          />
        </div>
      </div>
    );
  }
);

QuillEditor.displayName = "QuillEditor";