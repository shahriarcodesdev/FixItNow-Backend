import { Request, Response } from "express";
import httpStatus from "http-status";
import { catchAsync } from "../../utils/catchAsync";
import { categoryService } from "./category.service";

const createCategory = catchAsync(async (req: Request, res: Response) => {
  const result = await categoryService.createCategory(req.body);

  res.status(httpStatus.CREATED).json({
    success: true,
    statusCode: httpStatus.CREATED,
    message: "Category created successfully",
    data: result,
  });
});

const getCategories = async (
  req: Request,
  res: Response
) => {

  try {

    const categories =
      await categoryService.getCategories();


    res.status(200).json({

      success:true,

      statusCode:200,

      message:
        "Categories retrieved successfully",

      data: categories,

    });


  } catch(error:any) {

    res.status(500).json({

      success:false,

      message:error.message,

    });

  }

};

export const categoryController = {
  createCategory,
  getCategories,
};