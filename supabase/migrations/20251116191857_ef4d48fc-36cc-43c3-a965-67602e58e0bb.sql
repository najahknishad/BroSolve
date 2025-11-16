-- Create study logs table for tracking daily learning activities
CREATE TABLE IF NOT EXISTS public.study_logs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  student_id UUID NOT NULL,
  log_date DATE NOT NULL,
  hours_studied NUMERIC NOT NULL,
  topic_studied TEXT NOT NULL,
  completion_percentage INTEGER NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.study_logs ENABLE ROW LEVEL SECURITY;

-- Create policies for study logs
CREATE POLICY "Students can view their own study logs"
ON public.study_logs
FOR SELECT
USING (auth.uid() = student_id);

CREATE POLICY "Students can create their own study logs"
ON public.study_logs
FOR INSERT
WITH CHECK (auth.uid() = student_id);

CREATE POLICY "Students can update their own study logs"
ON public.study_logs
FOR UPDATE
USING (auth.uid() = student_id);

CREATE POLICY "Students can delete their own study logs"
ON public.study_logs
FOR DELETE
USING (auth.uid() = student_id);

-- Staff and admin can view all study logs
CREATE POLICY "Staff and admin can view all study logs"
ON public.study_logs
FOR SELECT
USING (has_role(auth.uid(), 'staff'::app_role) OR has_role(auth.uid(), 'admin'::app_role));

-- Create unique constraint to prevent duplicate entries for same date
CREATE UNIQUE INDEX study_logs_student_date_idx ON public.study_logs(student_id, log_date);

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_study_logs_updated_at
BEFORE UPDATE ON public.study_logs
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();