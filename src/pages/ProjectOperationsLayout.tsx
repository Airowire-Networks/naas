import { Outlet } from 'react-router-dom';

/**
 * ProjectOperationsLayout - Wrapper for nested project operations routes
 * Allows multiple child pages under the /project-operations route
 */
const ProjectOperationsLayout = () => {
  return <Outlet />;
};

export default ProjectOperationsLayout;
