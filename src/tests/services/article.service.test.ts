import prismaMock from '../prisma-mock';
import {
  deleteComment,
  favoriteArticle,
  unfavoriteArticle,
  updateArticle,
} from '../../app/routes/article/article.service';

describe('ArticleService', () => {
  describe('deleteComment', () => {
    test('should throw an error ', () => {
      // Given
      const id = 123;
      const idUser = 456;

      // When
      // @ts-ignore
      prismaMock.comment.findFirst.mockResolvedValue(null);

      // Then
      expect(deleteComment(id, idUser)).rejects.toThrowError();
    });
  });

  describe('favoriteArticle', () => {
    test('should return the favorited article', async () => {
      // Given
      const slug = 'How-to-train-your-dragon';
      const username = 'RealWorld';

      const mockedUserResponse = {
        id: 123,
        username: 'RealWorld',
        email: 'realworld@me',
        password: '1234',
        bio: null,
        image: null,
        token: '',
        demo: false,
      };

      const mockedArticleResponse = {
        id: 123,
        slug: 'How-to-train-your-dragon',
        title: 'How to train your dragon',
        description: '',
        body: '',
        createdAt: new Date(),
        updatedAt: new Date(),
        authorId: 456,
        tagList: [],
        favoritedBy: [],
        author: {
          username: 'RealWorld',
          bio: null,
          image: null,
          followedBy: [],
        },
      };

      // When
      // @ts-ignore
      prismaMock.user.findUnique.mockResolvedValue(mockedUserResponse);
      // @ts-ignore
      prismaMock.article.update.mockResolvedValue(mockedArticleResponse);

      // Then
      await expect(
        favoriteArticle(slug, mockedUserResponse.id)
      ).resolves.toHaveProperty('favoritesCount');
    });

    test('should throw an error if no user is found', async () => {
      // Given
      const id = 123;
      const slug = 'how-to-train-your-dragon';
      const username = 'RealWorld';

      // When
      prismaMock.user.findUnique.mockResolvedValue(null);

      // Then
      await expect(favoriteArticle(slug, id)).rejects.toThrowError();
    });
  });
  describe('unfavoriteArticle', () => {
    test('should return the unfavorited article', async () => {
      // Given
      const slug = 'How-to-train-your-dragon';
      const username = 'RealWorld';

      const mockedUserResponse = {
        id: 123,
        username: 'RealWorld',
        email: 'realworld@me',
        password: '1234',
        bio: null,
        image: null,
        token: '',
        demo: false,
      };

      const mockedArticleResponse = {
        id: 123,
        slug: 'How-to-train-your-dragon',
        title: 'How to train your dragon',
        description: '',
        body: '',
        createdAt: new Date(),
        updatedAt: new Date(),
        authorId: 456,
        tagList: [],
        favoritedBy: [],
        author: {
          username: 'RealWorld',
          bio: null,
          image: null,
          followedBy: [],
        },
      };

      // When
      prismaMock.user.findUnique.mockResolvedValue(mockedUserResponse);
      prismaMock.article.update.mockResolvedValue(mockedArticleResponse);

      // Then
      await expect(
        unfavoriteArticle(slug, mockedUserResponse.id)
      ).resolves.toHaveProperty('favoritesCount');
    });

    test('should throw an error if no user is found', async () => {
      // Given
      const id = 123;
      const slug = 'how-to-train-your-dragon';
      const username = 'RealWorld';

      // When
      prismaMock.user.findUnique.mockResolvedValue(null);

      // Then
      await expect(unfavoriteArticle(slug, id)).rejects.toThrowError();
    });
  });

  describe('updateArticle', () => {
    const slug = 'How-to-train-your-dragon-123';
    const userId = 123;
    const updatedArticleResponse = {
      id: 456,
      slug,
      title: 'How to train your dragon',
      description: 'Ever wonder how?',
      body: 'You have to believe',
      createdAt: new Date(),
      updatedAt: new Date(),
      authorId: userId,
      tagList: [{ name: 'dragons' }],
      favoritedBy: [],
      author: {
        username: 'RealWorld',
        bio: null,
        image: null,
        followedBy: [],
      },
    };

    const mockExistingArticle = () =>
      prismaMock.article.findFirst.mockResolvedValue({
        author: {
          id: userId,
          username: 'RealWorld',
        },
      } as any);

    const mockTransaction = () =>
      (prismaMock.$transaction as jest.Mock).mockImplementation(
        (callback: any) => callback(prismaMock)
      );

    test('should not touch tags when tagList is omitted', async () => {
      // Given
      mockExistingArticle();
      mockTransaction();
      prismaMock.article.update.mockResolvedValue(
        updatedArticleResponse as any
      );

      // When
      await updateArticle({ body: 'Updated body' }, slug, userId);

      // Then
      expect(prismaMock.$transaction).toHaveBeenCalledTimes(1);
      expect(prismaMock.article.update).toHaveBeenCalledTimes(1);
      expect(prismaMock.article.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.not.objectContaining({
            tagList: expect.anything(),
          }),
        })
      );
    });

    test('should clear tags when tagList is an empty array', async () => {
      // Given
      mockExistingArticle();
      mockTransaction();
      prismaMock.article.update
        .mockResolvedValueOnce(undefined as any)
        .mockResolvedValueOnce(updatedArticleResponse as any);

      // When
      await updateArticle({ body: 'Updated body', tagList: [] }, slug, userId);

      // Then
      expect(prismaMock.$transaction).toHaveBeenCalledTimes(1);
      expect(prismaMock.article.update).toHaveBeenNthCalledWith(1, {
        where: { slug },
        data: {
          tagList: {
            set: [],
          },
        },
      });
      expect(prismaMock.article.update).toHaveBeenNthCalledWith(
        2,
        expect.objectContaining({
          data: expect.not.objectContaining({
            tagList: expect.anything(),
          }),
        })
      );
    });

    test('should replace tags when a non-empty tagList is provided', async () => {
      // Given
      mockExistingArticle();
      mockTransaction();
      prismaMock.article.update
        .mockResolvedValueOnce(undefined as any)
        .mockResolvedValueOnce(updatedArticleResponse as any);

      // When
      await updateArticle({ tagList: ['dragons'] }, slug, userId);

      // Then
      expect(prismaMock.article.update).toHaveBeenNthCalledWith(1, {
        where: { slug },
        data: {
          tagList: {
            set: [],
          },
        },
      });
      expect(prismaMock.article.update).toHaveBeenNthCalledWith(
        2,
        expect.objectContaining({
          data: expect.objectContaining({
            tagList: {
              connectOrCreate: [
                {
                  create: { name: 'dragons' },
                  where: { name: 'dragons' },
                },
              ],
            },
          }),
        })
      );
    });

    test('should retry the transaction after a write conflict', async () => {
      // Given
      mockExistingArticle();
      prismaMock.article.update.mockResolvedValue(
        updatedArticleResponse as any
      );
      (prismaMock.$transaction as jest.Mock)
        .mockRejectedValueOnce({ code: 'P2034' })
        .mockImplementation((callback: any) => callback(prismaMock));

      // When
      await updateArticle({ body: 'Updated body' }, slug, userId);

      // Then
      expect(prismaMock.$transaction).toHaveBeenCalledTimes(2);
      expect(prismaMock.article.update).toHaveBeenCalledTimes(1);
    });
  });
});
