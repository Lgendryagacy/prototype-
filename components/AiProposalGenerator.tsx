import React, { useState } from 'react';
import { Button } from './ui/Button';
import { Sparkles, LoaderCircle } from 'lucide-react';

interface AiProposalGeneratorProps {
  jobData: any;
  userData: any;
  onGenerated: (text: string) => void;
}

const AiProposalGenerator: React.FC<AiProposalGeneratorProps> = ({ jobData, userData, onGenerated }) => {
  const [isLoading, setIsLoading] = useState(false);

  const generateProposal = async () => {
    setIsLoading(true);
    try {
      const skills = Array.isArray(userData?.skills) && userData.skills.length > 0
        ? userData.skills.slice(0, 4).join(', ')
        : Array.isArray(jobData?.skills) && jobData.skills.length > 0
          ? jobData.skills.slice(0, 4).join(', ')
          : 'modern web engineering';

      const draft = [
        `Hello,`,
        `I am excited to apply for the ${jobData?.title || 'role'}. As a ${userData?.role || 'specialist'} experienced with ${skills}, I have delivered production projects matching your requirements.`,
        `${userData?.bio ? `${userData.bio} ` : ''}I focus on clean architecture, transparent milestone delivery, and responsive communication from kickoff to completion.`,
        `I would welcome the opportunity to discuss your scope and timeline in detail. Best regards.`
      ].join('\n\n');

      onGenerated(draft);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-end">
      <Button variant="outline" onClick={generateProposal} disabled={isLoading}>
        {isLoading ? (
          <>
            <LoaderCircle className="w-4 h-4 mr-2 animate-spin" />
            Generating...
          </>
        ) : (
          <>
            <Sparkles className="w-4 h-4 mr-2 text-yellow-400" />
            Draft Proposal
          </>
        )}
      </Button>
    </div>
  );
};

export default AiProposalGenerator;